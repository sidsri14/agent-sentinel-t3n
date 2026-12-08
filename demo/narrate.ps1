Add-Type -AssemblyName System.Speech
$dir = 'D:\job-hunt-usd\agent-sentinel-t3n\demo\audio'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$lines = @(
  'Agent Sentinel: a travel data agent that cannot read your raw records.',
  'The problem: an agent needs travel facts, but a leaked key should never expose a passport or loyalty number in plaintext.',
  'The design: sensitive records stay in a tenant-owned enclave map. The agent receives a verified yes or no answer, or a delegated action.',
  'What was verified on testnet: contract 1154, the tenant flight map, and an agent DID funded with ten testnet credits. The delegation grant was active.',
  'The enclave invocation returned has passport true, saved true. That means the answer came from the enclave, not from raw customer data in the agent.',
  'Next: more masked data providers, a dashboard for delegations and credit burn, then a reviewed mainnet deployment.'
)
for ($i = 0; $i -lt $lines.Count; $i++) {
  $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
  $s.Rate = 1
  $s.SetOutputToWaveFile((Join-Path $dir ("line{0}.wav" -f ($i + 1))))
  $s.Speak($lines[$i]); $s.Dispose()
}
Get-ChildItem $dir -Filter *.wav | ForEach-Object { "$($_.Name) $($_.Length)" }
