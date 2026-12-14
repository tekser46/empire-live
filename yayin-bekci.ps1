# Yayin penceresi bekcisi: pencere kucultulurse geri getirip diger pencerelerin arkasina koyar; klavyeyi almaz.
# Kucultulmus pencereyi LIVE Studio yakalayamaz. Pencere kapatilinca bekci de kapanir.
Add-Type @"
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class Pencere {
  delegate bool Cb(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Cb cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
  public static List<IntPtr> Bul(HashSet<uint> pids) {
    var o = new List<IntPtr>();
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      var s = new StringBuilder(100); GetWindowText(h, s, 100);
      if (pids.Contains(p) && IsWindowVisible(h) && s.ToString() == "Empire Live") o.Add(h);
      return true;
    }, IntPtr.Zero);
    return o;
  }
}
"@

# one keeper is enough however many times the start file is run
$tek = New-Object System.Threading.Mutex($false, 'EmpireLiveYayinBekcisi')
if (-not $tek.WaitOne(0)) { exit }

function Find-YayinPenceresi {
  $ids = New-Object 'System.Collections.Generic.HashSet[uint32]'
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" |
    Where-Object { $_.CommandLine -like '*EmpireLive\yayin*' } |
    ForEach-Object { [void]$ids.Add([uint32]$_.ProcessId) }
  [Pencere]::Bul($ids)
}

$pencereler = @()
$bos = 0
while ($true) {
  $pencereler = @($pencereler | Where-Object { [Pencere]::IsWindow($_) })
  if ($pencereler.Count -eq 0) {
    # not open yet, or just closed: look for half a minute, then leave
    $pencereler = @(Find-YayinPenceresi)
    if ($pencereler.Count -eq 0) {
      if (++$bos -ge 15) { break }
      Start-Sleep -Seconds 2
      continue
    }
    $bos = 0
  }
  foreach ($p in $pencereler) {
    if ([Pencere]::IsIconic($p)) {
      [void][Pencere]::ShowWindow($p, 4)                              # restore without activating
      [void][Pencere]::SetWindowPos($p, [IntPtr]1, 0, 0, 0, 0, 0x13)  # to the back; keep place and size
    }
  }
  Start-Sleep -Seconds 1
}
