#!/usr/bin/env bash
# La configurazione di GitHub che nessun file dell'albero può portare. Idempotente: si rilancia quando serve (README.md).
set -euo pipefail

echo "==> 1/4 Etichette di Dependabot: senza, ogni sua PR scrive nel log «label could not be found»"
gh label create dependencies --color 0366D6 --description "Dependency updates" --force
gh label create github-actions --color 000000 --description "GitHub Actions updates" --force

echo "==> 2/4 Merge solo in squash: un commit per PR su main, con il titolo della PR e il corpo vuoto"
gh repo edit \
  --enable-squash-merge \
  --enable-merge-commit=false \
  --enable-rebase-merge=false \
  --squash-merge-commit-message pr-title

echo "==> 3/4 Permessi delle Actions: release-please apre le PR di release"
# Il default resta in sola lettura, il token di ogni workflow che non ne chiede altri: release-please.yml chiede la scrittura da sé.
gh api -X PUT "repos/{owner}/{repo}/actions/permissions/workflow" \
  -f default_workflow_permissions=read \
  -F can_approve_pull_request_reviews=true \
  || echo "   (se fallisce: Settings → Actions → General → Workflow permissions → ☑ Allow GitHub Actions to create and approve pull requests)"

echo "==> 4/4 Ruleset su main: la CI diventa un cancello, non un segnale"
# actor_id 5 è il ruolo admin del repository, per GitHub.
if [ "${ADMIN_BYPASS:-0}" = "1" ]; then
  bypass_actors='[{ "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "always" }]'
  echo "   ADMIN_BYPASS=1 → il ruolo admin può ancora spingere direttamente su main"
else
  bypass_actors='[]'
fi

ruleset_payload=$(cat << JSON
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "required_linear_history" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "require_extra_approval_for_unattributed_changes": true,
        "allowed_merge_methods": ["squash"]
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": true,
        "required_status_checks": [{ "context": "ci" }]
      }
    }
  ],
  "bypass_actors": ${bypass_actors}
}
JSON
)
# L'API dei ruleset accetta nomi doppi: senza questa ricerca un secondo lancio ne aggiungerebbe un altro 'main'.
if ! ruleset_id=$(gh api "repos/{owner}/{repo}/rulesets" --jq '[.[] | select(.name == "main") | .id] | first // empty'); then
  cat >&2 << 'EOF'
   ✗ GitHub ha rifiutato l'API dei ruleset (errore qui sopra): main NON è protetto, senza PR
     obbligatoria e senza il check 'ci' richiesto.
     Su un repository privato i ruleset chiedono GitHub Pro su un account personale, o GitHub
     Team o Enterprise Cloud su un'organizzazione: GitHub Free li ha solo sui repository pubblici.
     Alza il piano di chi possiede il repository, poi rilancia lo script: i passi 1-3 sono già
     applicati, e ogni passo è idempotente.
EOF
  exit 1
fi
if [ -n "$ruleset_id" ]; then
  echo "$ruleset_payload" | gh api -X PUT "repos/{owner}/{repo}/rulesets/$ruleset_id" --input - > /dev/null
  echo "   ruleset 'main' aggiornato (id $ruleset_id)"
else
  echo "$ruleset_payload" | gh api -X POST "repos/{owner}/{repo}/rulesets" --input - > /dev/null
  echo "   ruleset 'main' creato"
fi
if [ "${ADMIN_BYPASS:-0}" = "1" ]; then
  echo "   main accetta le PR con il check 'ci' verde, e il ruolo admin può ancora spingere direttamente"
else
  echo "   da qui main accetta solo PR con il check 'ci' verde: i push diretti sono rifiutati"
fi

cat << 'EOF'

==> DA FARE A MANO (un segreto non si automatizza da qui):

  RELEASE_PLEASE_TOKEN — PAT fine-grained con contents:write e pull_requests:write.
  Senza, la CI non gira sulle PR di release (con il GITHUB_TOKEN non parte).
    gh secret set RELEASE_PLEASE_TOKEN

EOF
echo "✓ Bootstrap di GitHub completo."
