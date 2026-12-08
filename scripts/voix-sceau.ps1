# SCEAU - lance l'enregistrement des voix du Cinema (Gemini TTS), et reprend tout seul chaque jour.
# La cle est demandee une seule fois (elle ne s'affiche pas) et gardee dans les variables de ton compte Windows.
# Pour l'oublier : [Environment]::SetEnvironmentVariable('GEMINI_API_KEY', $null, 'User')
Set-Location (Join-Path $PSScriptRoot '..')
$bonne = '^[A-Za-z0-9_.\-]{20,}$'
$cle = [Environment]::GetEnvironmentVariable('GEMINI_API_KEY', 'User')
if ($cle -and $cle -notmatch $bonne) { $cle = $null; Write-Host 'La cle gardee est abimee (mauvais collage) : on la redemande.' }
while (-not $cle) {
  # Read-Host normal : le Ctrl+V marche (en mode masque, il collait un caractere invisible).
  $c = (Read-Host 'Colle ta cle Gemini (Ctrl+V ou clic droit) puis Entree').Trim()
  Clear-Host
  if ($c -match $bonne) {
    $cle = $c
    [Environment]::SetEnvironmentVariable('GEMINI_API_KEY', $cle, 'User')
    Write-Host 'Cle gardee pour la prochaine fois.'
  } else { Write-Host 'Ca ne ressemble pas a une cle (lettres, chiffres, - et _ seulement). Reessaie.' }
}
$env:GEMINI_API_KEY = $cle
Write-Host 'Enregistrement des voix. Laisse cette fenetre ouverte et le PC allume.'
New-Item -ItemType Directory -Force 'scripts/voix-sceau' | Out-Null
node scripts/sceau-voix-gemini.mjs --attendre 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath 'scripts/voix-sceau/journal.txt'
Read-Host 'Termine. Appuie sur Entree pour fermer'
