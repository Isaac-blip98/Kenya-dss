:- use_module(library(http/json)).
:- use_module(kenya_rules).

:- initialization(main, main).

main :-
  current_prolog_flag(argv, Argv),
  % Expect the request JSON as the first (and typically only) argv item
  % after `--`.
  ( Argv = [JsonText0|_]
  -> true
  ;  halt(2)
  ),
  ensure_atom(JsonText0, JsonAtom),
  atom_json_dict(JsonAtom, Input, []),
  ( decide(Input, Result) ->
      atom_json_dict(OutJson, Result, [as(string)]),
      writeln(OutJson),
      halt(0)
  ; format(user_error, "decide/2 failed for Input=~w~n", [Input]),
    % Debug: check intermediate sanity and whether any destination scores
    ( kenya_rules:budget_tier(Input.budgetPerDayKES, Tier)
    -> true
    ;  Tier = _budget_tier_failed
    ),
    ( kenya_rules:season_for_month(Input.month, Season)
    -> true
    ;  Season = _season_for_month_failed
    ),
    ( kenya_rules:days_sane(Input.days, Days)
    -> true
    ;  Days = _days_sane_failed
    ),
    ( kenya_rules:interests_sane(Input.interests, Interests)
    -> true
    ;  Interests = _interests_sane_failed
    ),
    ( kenya_rules:style_sane(Input.style, Style)
    -> true
    ;  Style = _style_sane_failed
    ),
    format(user_error,
      "sanity: Tier=~w Season=~w Days=~w Interests=~w Style=~w~n",
      [Tier, Season, Days, Interests, Style]),
    findall(
      score_entry{ id:Id, name:Name, score:Score, reasons:Reasons, matchedInterests:Matched },
      kenya_rules:scored_destination(Tier, Season, Days, Interests, Style, Id, Name, Score, Reasons, Matched),
      Entries
    ),
    length(Entries, NEntries),
    format(user_error, "scored_destination entries: ~w~n", [NEntries]),
    kenya_rules:sort_desc_score(Entries, Sorted),
    kenya_rules:take_top(3, Sorted, Top3),
    format(user_error, "Top3: ~w~n", [Top3]),
    ( Top3 = [Top|_] ->
        TopId = Top.id,
        format(user_error, "TopId: ~w~n", [TopId]),
        ( kenya_rules:itinerary_for(TopId, Days, Itinerary) ->
            length(Itinerary, ItLen),
            format(user_error, "itinerary_for ok (len=~w)~n", [ItLen])
        ; format(user_error, "itinerary_for failed for TopId=~w~n", [TopId])
        ),
        ( kenya_rules:budget_estimate_for(TopId, Tier, Days, EstBudget) ->
            format(user_error, "budget_estimate_for ok (~w)~n", [EstBudget])
        ; format(user_error, "budget_estimate_for failed for TopId=~w~n", [TopId])
        )
    ; format(user_error, "Top3 selection produced empty list~n", [])
    ),
    halt(1)
  ).

ensure_atom(A, A) :-
  atom(A),
  !.
ensure_atom(S, Atom) :-
  string(S),
  !,
  atom_string(Atom, S).

