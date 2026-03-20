% Kenya starter dataset for a destination decision support system.
% Notes:
% - Budget is handled as "KES per person per day".
% - Months are 1..12.
% - Season mapping is simplified into dry vs wet.

% --- Destination catalog ---

% dest(Id, Name, StyleTags, InterestTags, BestSeasons, MinDays, MaxDays).
dest(nairobi, "Nairobi", [city, culture, wildlife], [culture, wildlife, photography], [dry], 1, 3).
dest(masai_mara, "Maasai Mara", [wildlife, adventure, safari], [wildlife, photography, adventure], [dry], 3, 6).
dest(amboseli, "Amboseli", [wildlife, safari], [wildlife, photography], [dry], 2, 5).
dest(lake_nakuru, "Lake Nakuru", [wildlife, family], [wildlife, photography, birding], [dry, wet], 2, 4).
dest(samburu, "Samburu", [wildlife, offbeat], [wildlife, photography, adventure], [dry], 3, 5).
dest(diani, "Diani Beach", [beach, relaxation], [beach, relaxation, family], [dry], 3, 7).
dest(tsavo, "Tsavo", [wildlife, adventure], [wildlife, adventure, hiking], [dry, wet], 3, 6).
dest(hells_gate, "Hell's Gate", [adventure, hiking], [adventure, hiking, photography], [dry], 2, 3).
dest(lamu, "Lamu", [culture, coast, relaxation], [culture, coast, relaxation, family], [wet, dry], 3, 6).

% dest_cost_multiplier(Id, BudgetTier, Multiplier).
% BudgetTier is one of: budget, mid, premium.
% Estimated cost per day is: base_cost_per_day(BudgetTier) * Multiplier.
dest_cost_multiplier(nairobi, budget, 0.8).
dest_cost_multiplier(nairobi, mid, 1.0).
dest_cost_multiplier(nairobi, premium, 1.4).

dest_cost_multiplier(masai_mara, budget, 1.6).
dest_cost_multiplier(masai_mara, mid, 2.0).
dest_cost_multiplier(masai_mara, premium, 2.8).

dest_cost_multiplier(amboseli, budget, 1.3).
dest_cost_multiplier(amboseli, mid, 1.7).
dest_cost_multiplier(amboseli, premium, 2.5).

dest_cost_multiplier(lake_nakuru, budget, 1.0).
dest_cost_multiplier(lake_nakuru, mid, 1.3).
dest_cost_multiplier(lake_nakuru, premium, 1.9).

dest_cost_multiplier(samburu, budget, 1.4).
dest_cost_multiplier(samburu, mid, 1.8).
dest_cost_multiplier(samburu, premium, 2.6).

dest_cost_multiplier(diani, budget, 1.0).
dest_cost_multiplier(diani, mid, 1.35).
dest_cost_multiplier(diani, premium, 2.1).

dest_cost_multiplier(tsavo, budget, 1.2).
dest_cost_multiplier(tsavo, mid, 1.6).
dest_cost_multiplier(tsavo, premium, 2.4).

dest_cost_multiplier(hells_gate, budget, 0.9).
dest_cost_multiplier(hells_gate, mid, 1.15).
dest_cost_multiplier(hells_gate, premium, 1.7).

dest_cost_multiplier(lamu, budget, 0.95).
dest_cost_multiplier(lamu, mid, 1.2).
dest_cost_multiplier(lamu, premium, 1.8).

% --- Interest / style helpers ---

interest_tag_alias(wildlife, wildlife).
interest_tag_alias(photography, photography).
interest_tag_alias(culture, culture).
interest_tag_alias(beach, beach).
interest_tag_alias(relaxation, relaxation).
interest_tag_alias(adventure, adventure).
interest_tag_alias(hiking, hiking).
interest_tag_alias(birding, birding).
interest_tag_alias(family, family).
interest_tag_alias(coast, coast).

% style_to_interest/2 maps a single travel style into a primary interest tag.
style_to_interest(wildlife, wildlife).
style_to_interest(beach, beach).
style_to_interest(culture, culture).
style_to_interest(adventure, adventure).
style_to_interest(relaxation, relaxation).

% --- Base cost tiers (KES per day) ---
base_cost_per_day(budget, 8000).
base_cost_per_day(mid, 15000).
base_cost_per_day(premium, 30000).

