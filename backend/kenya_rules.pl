:- module(kenya_rules, [
  decide/2
]).

% `kenya_data.pl` doesn't declare its own `:- module(...)` header, so we
% load it into this module context rather than importing it as a module.
:- ensure_loaded(kenya_data).

% decide(+Input, -ResultDict)
% Input is a dict with keys:
% - budgetPerDayKES (number)
% - days (integer)
% - month (1..12)
% - interests (list of atoms as strings or atoms)
% - style (atom as string/atom, optional)
decide(Input, Result) :-
  budget_tier(Input.budgetPerDayKES, Tier),
  season_for_month(Input.month, Season),
  days_sane(Input.days, Days),
  interests_sane(Input.interests, Interests),
  style_sane(Input.style, Style),
  findall(
    score_entry{ id:Id, name:Name, score:Score, reasons:Reasons, matchedInterests:Matched },
    scored_destination(Tier, Season, Days, Interests, Style, Id, Name, Score, Reasons, Matched),
    Entries
  ),
  sort_desc_score(Entries, Sorted),
  take_top(3, Sorted, Top3),
  Top3 = [Top|_],
  TopId = Top.id,
  itinerary_for(TopId, Days, Itinerary),
  budget_estimate_for(TopId, Tier, Days, EstBudget),
  Result = _{
    ok: true,
    inputs: Input,
    season: Season,
    budgetTier: Tier,
    recommendedDestinations: Top3,
    itinerary: Itinerary,
    estimatedBudgetKES: EstBudget
  }.

% --- Sanity helpers ---

days_sane(D, Days) :- integer(D), D > 0, Days = D, !.
days_sane(_, 3).

interests_sane(List, Interests) :-
  (is_list(List) -> maplist(normalize_interest, List, Interests) ; Interests = []).

style_sane(StyleIn, StyleOut) :-
  ( var(StyleIn)
  ; StyleIn == null
  ; StyleIn == "null"
  ) ->
    StyleOut = none
  ; normalize_style(StyleIn, StyleOut).

normalize_interest(I, Out) :-
  ( atom(I) -> Out = I
  ; string(I), !, lower_atom(I, Out)
  ; atom_string(I, S), lower_atom(S, Out)
  ),
  (interest_tag_alias(Out, Out) -> true ; Out = Out).

normalize_style(SIn, StyleOut) :-
  ( atom(SIn) -> lower_atom(SIn, StyleOut)
  ; string(SIn), !, lower_atom(SIn, StyleOut)
  ; atom_string(SIn, SS), lower_atom(SS, StyleOut)
  ).

lower_atom(S, Out) :-
  string(S), !,
  string_lower(S, LS),
  atom_string(Out, LS).
lower_atom(A, Out) :-
  atom(A),
  atom_string(A, AS),
  string_lower(AS, LS),
  atom_string(Out, LS).

% --- Derived facts ---

budget_tier(BudgetPerDay, budget) :- BudgetPerDay =< 12000, !.
budget_tier(BudgetPerDay, mid) :- BudgetPerDay =< 26000, !.
budget_tier(_, premium).

season_for_month(M, dry) :-
  member(M, [12,1,2,6,7,8,9]), !.
season_for_month(_, wet).

% --- Scoring ---

scored_destination(Tier, Season, Days, Interests, Style, Id, Name, Score, Reasons, Matched) :-
  dest(Id, Name, StyleTags, DestInterests, BestSeasons, MinDays, MaxDays),
  matched_interests(Interests, DestInterests, Matched),
  interests_score(Matched, InterestScore),
  style_score(Style, StyleTags, StyleScore),
  season_score(Season, BestSeasons, SeasonScore),
  time_score(Days, MinDays, MaxDays, TimeScore),
  budget_score(Tier, Id, BudgetPerDayApprox, Days, BudgetScore),
  Score is InterestScore + StyleScore + SeasonScore + TimeScore + BudgetScore,
  build_reasons(Matched, Style, StyleScore, Season, BestSeasons, SeasonScore, Days, MinDays, MaxDays, TimeScore, BudgetScore, Reasons),
  % Ensure stable sorting even if some components are missing
  (var(BudgetPerDayApprox) -> true ; true).

matched_interests(UserInterests, DestInterests, Matched) :-
  include(intersection_present(DestInterests), UserInterests, RawMatched),
  % remove duplicates
  sort(RawMatched, Matched).

intersection_present(DestInterests, X) :- member(X, DestInterests).

interests_score(Matched, Score) :-
  length(Matched, N),
  Score is N * 25.

style_score(none, _StyleTags, 0) :- !.
style_score(Style, StyleTags, 18) :- member(Style, StyleTags), !.
style_score(_, _, 0).

season_score(Season, BestSeasons, 20) :- member(Season, BestSeasons), !.
season_score(_, _, -8).

time_score(Days, MinDays, MaxDays, 12) :-
  Days >= MinDays, Days =< MaxDays, !.
time_score(Days, MinDays, MaxDays, Penalty) :-
  clamp_val(Days, MinDays, MaxDays, Clamped),
  Dist is abs(Days - Clamped),
  Penalty is - (Dist * 4).

clamp(X, Lo, _) :- X < Lo, !.
clamp(_, _, Hi) :- Hi.
clamp(X, _, _) :- X.

% Like `clamp/3` but returns the clamped value so it can be used in arithmetic.
clamp_val(X, Lo, _, Lo) :- X < Lo, !.
clamp_val(X, _, Hi, Hi) :- X > Hi, !.
clamp_val(X, _, _, X).

% budget_score gives a penalty/bonus based on predicted cost per day for the tier.
budget_score(Tier, Id, _BudgetPerDayApprox, Days, Score) :-
  base_cost_per_day(Tier, Base),
  dest_cost_multiplier(Id, Tier, Mult),
  PredictedPerDay is Base * Mult,
  % We don't have exact budgetPerDay (only tier). Heuristic:
  % - budget -> BudgetPerDayApprox 11000
  % - mid -> 18000
  % - premium -> 32000
  approx_budget_per_day(Tier, Approx),
  Diff is Approx - PredictedPerDay,
  ( Diff >= 0 ->
      Score is 15
  ;   % penalize proportionally, cap to avoid extreme negatives
      AbsDiff is abs(Diff),
      Score is - min(25, round(AbsDiff / 4000) * 8)
  ),
  (Days > 0 -> true ; true).

approx_budget_per_day(budget, 11000).
approx_budget_per_day(mid, 18000).
approx_budget_per_day(premium, 32000).

% --- Reasons ---

build_reasons(Matched, Style, StyleScore, Season, BestSeasons, SeasonScore, Days, MinDays, MaxDays, TimeScore, BudgetScore, Reasons) :-
  % Convert style back into a reason atom for readability
  (Style == none -> StyleReason = "No style preference"
  ; StyleReason = Style
  ),
  reasons_from_interests(Matched, InterestReasons),
  ( StyleScore > 0 ->
      format(atom(StyleReasonStr), "Style: ~w", [StyleReason]),
      StyleReasons = [StyleReasonStr]
  ; StyleReasons = ["Style mismatch or neutral"]
  ),
  ( member(Season, BestSeasons) ->
      format(atom(SeasonReasonStr), "Season: ~w", [Season]),
      SeasonReasons = [SeasonReasonStr]
  ; SeasonReasons = ["Season likely less optimal"]
  ),
  (Days >= MinDays, Days =< MaxDays -> TimeReasons = ["Good trip length fit"]
  ; TimeReasons = ["Trip length is a bit outside the ideal window"]
  ),
  format(atom(BudgetReasonStr), "budgetScore: ~w", [BudgetScore]),
  BudgetReasons = [BudgetReasonStr],
  % Keep reasons compact for UI
  flatten_reasons([InterestReasons, StyleReasons, SeasonReasons, TimeReasons, BudgetReasons], Flat),
  take_top(5, Flat, Reasons).

reasons_from_interests([], []).
reasons_from_interests([H|T], [Reason|Out]) :-
  format(atom(Reason), "Matched interest: ~w", [H]),
  reasons_from_interests(T, Out).

% flatten list of lists -> flat list
flatten_reasons(ListOfLists, Flat) :-
  append(ListOfLists, Flat0),
  findall(X, (member(X, Flat0)), Flat).

take_top(N, List, Top) :-
  length(List, L),
  ( L =< N ->
      Top = List
  ; length(Top, N),
    append(Top, _, List)
  ).

sort_desc_score(Entries, Sorted) :-
  predsort(score_cmp, Entries, Sorted).

score_cmp(Delta, A, B) :-
  ( A.score >= B.score ->
      Delta = (<)
  ;  Delta = (>)
  ).

% --- Itinerary + budget estimation ---

itinerary_for(nairobi, Days, Itinerary) :- itinerary_template(nairobi, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(masai_mara, Days, Itinerary) :- itinerary_template(masai_mara, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(amboseli, Days, Itinerary) :- itinerary_template(amboseli, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(lake_nakuru, Days, Itinerary) :- itinerary_template(lake_nakuru, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(samburu, Days, Itinerary) :- itinerary_template(samburu, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(diani, Days, Itinerary) :- itinerary_template(diani, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(tsavo, Days, Itinerary) :- itinerary_template(tsavo, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(hells_gate, Days, Itinerary) :- itinerary_template(hells_gate, Template), build_itinerary(Days, Template, Itinerary).
itinerary_for(lamu, Days, Itinerary) :- itinerary_template(lamu, Template), build_itinerary(Days, Template, Itinerary).

build_itinerary(Days, Template, Itinerary) :-
  length(Template, TLen),
  (TLen =:= 0 ->
    Itinerary = []
  ; build_itinerary_1(1, Days, Template, TLen, Itinerary)
  ).

build_itinerary_1(Day, Days, _Template, _TLen, []) :- Day > Days, !.
build_itinerary_1(Day, Days, Template, TLen, [Item|Rest]) :-
  Index is ((Day - 1) mod TLen) + 1,
  nth1(Index, Template, Act),
  Act = activity{ location:Loc, activity:Text },
  Item = _{ day:Day, location:Loc, activity:Text },
  Next is Day + 1,
  build_itinerary_1(Next, Days, Template, TLen, Rest).

% budget_estimate_for(Id, Tier, Days, TotalKES)
budget_estimate_for(Id, Tier, Days, Total) :-
  base_cost_per_day(Tier, Base),
  dest_cost_multiplier(Id, Tier, Mult),
  PerDay is Base * Mult,
  Total is PerDay * Days.

% Itinerary templates for each destination (cycled if Days > template length).
% activity{location:..., activity:...}

itinerary_template(nairobi, [
  activity{ location:"Nairobi City", activity:"City highlights + local markets" },
  activity{ location:"Nairobi National Park", activity:"Morning wildlife drive and photo stops" },
  activity{ location:"Karen / Giraffe area", activity:"Cultural visit and relaxed evening" }
]).

itinerary_template(masai_mara, [
  activity{ location:"Maasai Mara", activity:"Arrival + sunset game drive" },
  activity{ location:"Maasai Mara", activity:"Full day game drive (wildlife + photography)" },
  activity{ location:"Maasai Mara", activity:"Cultural encounter and guided walk (optional)" },
  activity{ location:"Maasai Mara", activity:"Morning game drive + campfire night" }
]).

itinerary_template(amboseli, [
  activity{ location:"Amboseli", activity:"Arrival + evening views of Kilimanjaro" },
  activity{ location:"Amboseli National Park", activity:"Morning game drive (elephants + photos)" },
  activity{ location:"Amboseli", activity:"Community visit + relaxed afternoon" }
]).

itinerary_template(lake_nakuru, [
  activity{ location:"Lake Nakuru", activity:"Birding-focused drive + viewpoints" },
  activity{ location:"Lake Nakuru", activity:"Rhino / wildlife spotting session" },
  activity{ location:"Nakuru area", activity:"Leisure + local crafts time" }
]).

itinerary_template(samburu, [
  activity{ location:"Samburu", activity:"Arrival + sunset game drive" },
  activity{ location:"Samburu", activity:"Full day game drive (unique species)" },
  activity{ location:"Samburu", activity:"Cultural experience and starry evening" }
]).

itinerary_template(diani, [
  activity{ location:"Diani Beach", activity:"Beach day + snorkeling intro (optional)" },
  activity{ location:"Diani", activity:"Swim/relax + local seafood lunch" },
  activity{ location:"Coastline", activity:"Sunset walk and relaxation" }
]).

itinerary_template(tsavo, [
  activity{ location:"Tsavo", activity:"Arrival + first wildlife search" },
  activity{ location:"Tsavo", activity:"Full day game drive (adventure + photos)" },
  activity{ location:"Tsavo region", activity:"Scenic walk / light hike (optional)" }
]).

itinerary_template(hells_gate, [
  activity{ location:"Hell's Gate", activity:"Hike through scenic viewpoints" },
  activity{ location:"Hell's Gate", activity:"Optional cycling/rock formations + photos" },
  activity{ location:"Hell's Gate", activity:"Relaxed evening + local dinner" }
]).

itinerary_template(lamu, [
  activity{ location:"Lamu Old Town", activity:"Historic town walk + Swahili culture" },
  activity{ location:"Lamu", activity:"Beach-relax or dhow area visit" },
  activity{ location:"Lamu", activity:"Local food experience + crafts market" },
  activity{ location:"Lamu", activity:"Sunset views + relaxed night" }
]).

% --- JSON-friendly entry format helpers ---

