# 포즈 키(nh_bridge.py ClaudeDesk)가 부름. Claude 창에서 음성 대화 단추 하나만 찾아 누르고, 글이나 엔터는 보내지 않음
# -Do find: Claude 앱을 켬 / start: 'Talk to Claude' 누름 / end: 'End call' 누름. 끝난 값: 0 했음, 1 단추를 못 찾음
param([string]$Do = 'start', [long]$Window = 0, [int]$Wait = 6)
$ErrorActionPreference = 'Stop'
try {
  if ($Do -eq 'find') {
    $app = Get-StartApps | Where-Object { $_.Name -eq 'Claude' } | Select-Object -First 1
    if (-not $app) { exit 1 }
    Start-Process explorer.exe ('shell:AppsFolder\' + $app.AppID)
    exit 0
  }
  Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
  $A = [System.Windows.Automation.AutomationElement]
  $kind = New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)
  $begin = '^(Talk to Claude|Start (a )?voice (call|mode)|Use voice mode|Claude(와|랑|에게) ?(대화|통화|이야기|말)(하기|하세요)?|음성 (통화|대화|모드)( (시작|사용)(하기)?)?|통화 시작(하기)?)$'
  $finish = '^(End call|End voice (call|mode)|(음성 )?(통화|대화) (종료|끝내기|끊기)(하기)?|전화 끊기)$'
  $until = (Get-Date).AddSeconds($Wait)
  do {
    $cache = New-Object System.Windows.Automation.CacheRequest
    $cache.Add($A::NameProperty)
    $cache.Add($A::IsEnabledProperty)
    $cache.Add([System.Windows.Automation.InvokePattern]::Pattern)
    $go = $cache.Activate()
    try { $all = $A::FromHandle([IntPtr]$Window).FindAll([System.Windows.Automation.TreeScope]::Descendants, $kind) } finally { $go.Dispose() }
    $on = $null; $off = $null
    foreach ($b in $all) {
      $n = ([string]$b.Cached.Name).Trim()
      if (-not $b.Cached.IsEnabled) { continue }
      if ($n -match $finish) { $off = $b } elseif ($n -match $begin) { $on = $b }
    }
    if ($Do -eq 'start' -and $off) { exit 0 }
    $hit = if ($Do -eq 'end') { $off } else { $on }
    if ($hit) { $hit.GetCachedPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke(); exit 0 }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $until)
} catch { }
exit 1
