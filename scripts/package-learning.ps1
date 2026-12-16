$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root 'cache/AI-Lab-完整学习包.zip'
$items = @('开始学习.html','面试题库.json','面试专题.json','学习地图.md','跟谁学.md','AI.opml') | ForEach-Object { Get-Item -LiteralPath (Join-Path $root $_) }
foreach ($dir in @('简报','本地精读','知识库','日报')) {
  $items += @(Get-ChildItem -LiteralPath (Join-Path $root $dir) -Recurse -File | Where-Object { $_.Extension -in '.json','.md' })
}
$temp = "$target.$([guid]::NewGuid()).tmp"
$zip = [IO.Compression.ZipFile]::Open($temp,[IO.Compression.ZipArchiveMode]::Create,[Text.Encoding]::UTF8)
try {
 foreach ($item in $items) {
  if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -and $item.LinkType) { throw 'Unexpected link' }
  if ([IO.File]::ReadAllText($item.FullName) -match 'AQ\.[A-Za-z0-9_-]{32,}|AIza[A-Za-z0-9_-]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY') {throw 'Unexpected credential'}
  $rel = $item.FullName.Substring($root.Length+1).Replace('\','/')
  [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$item.FullName,$rel)
 }
} finally { $zip.Dispose() }
$check=[IO.Compression.ZipFile]::OpenRead($temp)
try {
 if ($check.Entries.Count -ne $items.Count) {throw 'Archive incomplete'}
 foreach ($item in $items) {
  $entry=$check.GetEntry($item.FullName.Substring($root.Length+1).Replace('\','/'))
  if (!$entry -or $entry.Length -ne $item.Length) {throw 'Entry mismatch'}
  $stream=$entry.Open()
  try {if ((Get-FileHash -InputStream $stream).Hash -ne (Get-FileHash -LiteralPath $item.FullName).Hash) {throw 'Archive mismatch'}} finally {$stream.Dispose()}
 }
} finally { $check.Dispose() }
Move-Item -LiteralPath $temp -Destination $target -Force
Write-Output "$($items.Count) verified entries, $((Get-Item $target).Length) bytes"
