$root='D:/Guelph/OneDrive - University of Guelph/Github/MISLResearch-sites/assets/images'
$base='C:/Users/Sheng/.codex/generated_images/01a23a49-08e0-7350-b0a8-efed1a29663f'
$items=@(@('exec-fd1b7285-fcb8-4317-aa1c-b7730a9c6508.png','robotics-collaboration.jpg'),@('exec-57bcabc3-6fba-4e6f-ad3d-d2a742129178.png','robotics-disassembly.jpg'),@('exec-b1ca8b13-3352-48b8-9351-79f5f2475bb3.png','robotics-assembly.jpg'),@('exec-0527974d-e6e4-4f2b-9920-8603c93938da.png','robotics-manipulation.jpg'))
foreach($item in $items) { if(-not (Test-Path -LiteralPath (Join-Path $base $item[0])) -or (Test-Path -LiteralPath (Join-Path $root $item[1]))) {throw 'Source or destination check failed.'} }
Add-Type -AssemblyName System.Drawing
$codec=[System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object MimeType -eq 'image/jpeg'
foreach($item in $items) { $im=[System.Drawing.Image]::FromFile((Join-Path $base $item[0])); try { $ep=New-Object System.Drawing.Imaging.EncoderParameters(1); $ep.Param[0]=New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality,[long]85); $im.Save((Join-Path $root $item[1]),$codec,$ep); $ep.Dispose() } finally { $im.Dispose() } }
Write-Output 'Saved four optimized robotics images.'
