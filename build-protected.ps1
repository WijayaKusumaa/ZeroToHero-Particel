# Build script untuk membuat versi produksi terproteksi (obfuscated) + checksum SHA-256
# Jalankan di PowerShell: .\build-protected.ps1

$ErrorActionPreference = "Stop"

Write-Host "[1/3] Menyiapkan folder dist/..."
New-Item -ItemType Directory -Force -Path "dist" | Out-Null
Copy-Item "index.html", "style.css", "LICENSE" "dist\" -Force
Copy-Item "img", "audio" "dist\" -Recurse -Force

Write-Host "[2/3] Mengacak (obfuscate) script.js..."
if (Get-Command npx -ErrorAction SilentlyContinue) {
  npx --yes javascript-obfuscator "script.js" `
    --output "dist/script.js" `
    --compact true `
    --control-flow-flattening true `
    --control-flow-flattening-threshold 0.75 `
    --dead-code-injection true `
    --dead-code-injection-threshold 0.3 `
    --string-array true `
    --string-array-encoding "rc4" `
    --string-array-threshold 0.8 `
    --self-defending true `
    --disable-console-output true
} else {
  Write-Warning "Node.js / npx tidak ditemukan. Menyalin script.js tanpa obfuscation."
  Copy-Item "script.js" "dist\script.js" -Force
}

Write-Host "[3/3] Membuat CHECKSUMS.sha256..."
$files = Get-ChildItem -File -Recurse -Exclude "CHECKSUMS.sha256" | Where-Object { $_.FullName -notmatch "\\dist\\" }
$lines = foreach ($f in $files) {
  $hash = (Get-FileHash -Path $f.FullName -Algorithm SHA256).Hash.ToLower()
  $rel = $f.FullName.Substring((Get-Location).Path.Length + 1).Replace("\", "/")
  "$hash  $rel"
}
$lines | Set-Content -Path "CHECKSUMS.sha256" -Encoding UTF8

Write-Host "Selesai! Versi produksi ada di folder dist/ dan sidik jari SHA-256 di CHECKSUMS.sha256."
