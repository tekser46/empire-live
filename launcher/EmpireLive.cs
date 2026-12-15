// Empire Live başlatıcısı: tek tıkla oyun sunucusunu, yönetim panelini, yayın (oyun) penceresini ve
// yapay zekâ sunucu penceresini açar. Sistem tepsisinde durur; küçülen yayın pencerelerini geri getirir.
//
// Derleme: launcher\derle.cmd (Windows'un kendi C# derleyicisiyle; ek program indirmez). Çıktı: EmpireLive.exe
// Bu program TikTok'a BAĞLANMAZ: bağlantı yalnız panelden "Bağlan" ile kurulur.
//
// Seçenekler:  --port=3001      sunucu kapısı (varsayılan: SERVER_PORT ya da 3001)
//              --sadece-sunucu  sunucuyu (gerekirse) başlatır, hazır olunca çıkar; pencere açmaz
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

static class Win
{
    delegate bool EnumCb(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumCb cb, IntPtr l);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint flags);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();

    /// <summary>A visible Chrome window whose title is exactly this (an app window has no "- Google Chrome" tail).</summary>
    public static IntPtr Find(string title, bool contains)
    {
        IntPtr found = IntPtr.Zero;
        EnumWindows(delegate(IntPtr h, IntPtr l)
        {
            if (!IsWindowVisible(h)) return true;
            StringBuilder cls = new StringBuilder(64);
            GetClassName(h, cls, 64);
            if (cls.ToString() != "Chrome_WidgetWin_1") return true;
            StringBuilder text = new StringBuilder(200);
            GetWindowText(h, text, 200);
            string t = text.ToString();
            if (contains ? t.Contains(title) : t == title) { found = h; return false; }
            return true;
        }, IntPtr.Zero);
        return found;
    }

    public static void Place(IntPtr h, int x, int y, int w, int hh)
    {
        SetWindowPos(h, IntPtr.Zero, x, y, w, hh, 0x0010 | 0x0004); // no activate, keep z-order
    }

    /// <summary>A minimized broadcast window cannot be captured: bring it back without taking focus, behind the others.</summary>
    public static void Restore(IntPtr h)
    {
        if (!IsIconic(h)) return;
        ShowWindow(h, 4);
        SetWindowPos(h, (IntPtr)1, 0, 0, 0, 0, 0x0013);
    }
}

class Launcher : ApplicationContext
{
    // what the windows are called (their page titles)
    const string GameTitle = "Empire Live";
    const string PresenterTitle = "Empire Live Sunucu";
    const string AdminTitle = "Yönetim Paneli";

    static int port = 3001;
    static string root;
    static string profile;
    static Process serverProcess;          // only if this program started the server
    static volatile bool serverUp;

    NotifyIcon tray;
    ToolStripMenuItem statusItem;
    ToolStripMenuItem startItem;
    System.Windows.Forms.Timer keeper;
    int tick;

    [STAThread]
    static int Main(string[] args)
    {
        Win.SetProcessDPIAware();
        root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
        profile = Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA") ?? root, @"EmpireLive\yayin");
        string env = Environment.GetEnvironmentVariable("SERVER_PORT");
        int parsed;
        if (!string.IsNullOrEmpty(env) && int.TryParse(env, out parsed)) port = parsed;
        bool onlyServer = false;
        foreach (string a in args)
        {
            if (a.StartsWith("--port=") && int.TryParse(a.Substring(7), out parsed)) port = parsed;
            if (a == "--sadece-sunucu") onlyServer = true;
        }

        if (!File.Exists(Path.Combine(root, @"apps\game\dist\index.html")))
        {
            Warn("Oyunun derlenmiş dosyaları yok. Önce proje klasöründe şunu çalıştırın:  pnpm build");
            return 1;
        }

        bool first;
        Mutex single = new Mutex(true, @"Local\EmpireLiveBaslatici" + port, out first);
        try
        {
            if (onlyServer)
            {
                string problem = EnsureServer();
                if (problem != null) { Console.Error.WriteLine(problem); return 1; }
                return 0;
            }
            if (!first)
            {
                // already running: just open whatever is missing, then go
                string again = Boot();
                if (again != null) Warn(again);
                return again == null ? 0 : 1;
            }
            Application.EnableVisualStyles();
            Application.Run(new Launcher());
            return 0;
        }
        finally
        {
            if (first) single.ReleaseMutex();
        }
    }

    static void Warn(string text)
    {
        MessageBox.Show(text, "Empire Live", MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }

    // ---- server ------------------------------------------------------------------------------

    static bool Healthy()
    {
        try
        {
            HttpWebRequest r = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/api/health");
            r.Timeout = 1500;
            r.UserAgent = "EmpireLive-Baslatici";
            using (HttpWebResponse resp = (HttpWebResponse)r.GetResponse()) return (int)resp.StatusCode == 200;
        }
        catch { return false; }
    }

    /// <summary>Starts the game server if it is not answering; returns a problem text, or null when it is up.</summary>
    static string EnsureServer()
    {
        if (Healthy()) { serverUp = true; return null; }
        try
        {
            Directory.CreateDirectory(Path.Combine(root, "logs"));
            ProcessStartInfo info = new ProcessStartInfo("cmd.exe", "/d /s /c \"pnpm start > logs\\sunucu-konsol.log 2>&1\"");
            info.WorkingDirectory = root;
            info.UseShellExecute = false;
            info.CreateNoWindow = true;
            info.EnvironmentVariables["SERVER_PORT"] = port.ToString();
            serverProcess = Process.Start(info);
        }
        catch (Exception e)
        {
            return "Sunucu başlatılamadı: " + e.Message;
        }
        for (int i = 0; i < 90; i++)
        {
            Thread.Sleep(1000);
            if (Healthy()) { serverUp = true; return null; }
            if (serverProcess != null && serverProcess.HasExited)
                return "Sunucu açılırken kapandı. Ayrıntı: logs\\sunucu-konsol.log (pnpm kurulu mu, kapı " + port + " boş mu?)";
        }
        return "Sunucu 90 saniyede açılmadı. Ayrıntı: logs\\sunucu-konsol.log";
    }

    static void StopServer()
    {
        if (serverProcess == null || serverProcess.HasExited) return;
        try
        {
            ProcessStartInfo kill = new ProcessStartInfo("taskkill", "/PID " + serverProcess.Id + " /T /F");
            kill.CreateNoWindow = true;
            kill.UseShellExecute = false;
            Process p = Process.Start(kill);
            p.WaitForExit(8000);
        }
        catch { }
    }

    // ---- windows -----------------------------------------------------------------------------

    static string ChromePath()
    {
        string[] keys = {
            @"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe",
            @"HKEY_CURRENT_USER\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" };
        foreach (string k in keys)
        {
            string v = Registry.GetValue(k, "", null) as string;
            if (v != null && File.Exists(v)) return v;
        }
        string[] places = {
            Environment.GetEnvironmentVariable("ProgramFiles") + @"\Google\Chrome\Application\chrome.exe",
            Environment.GetEnvironmentVariable("ProgramFiles(x86)") + @"\Google\Chrome\Application\chrome.exe",
            Environment.GetEnvironmentVariable("LOCALAPPDATA") + @"\Google\Chrome\Application\chrome.exe" };
        foreach (string p in places) if (File.Exists(p)) return p;
        return null;
    }

    static string PresenterFile()
    {
        string own = Environment.GetEnvironmentVariable("PRESENTER_FILE");
        return !string.IsNullOrEmpty(own) ? own : Path.Combine(root, @"data\avatar\sunucu.vrm");
    }

    /// <summary>One Chrome app window of the broadcast profile, placed once it shows up (unless it is already open).</summary>
    static string OpenWindow(string url, string title, bool contains, int x, int y, int w, int h)
    {
        if (Win.Find(title, contains) != IntPtr.Zero) return null;
        string chrome = ChromePath();
        if (chrome == null) return "Google Chrome bulunamadı; yayın pencereleri onunla açılır.";
        string flags = "--app=\"" + url + "\" --user-data-dir=\"" + profile + "\" --window-size=" + w + "," + h + " --window-position=" + x + "," + y +
            " --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --disable-backgrounding-occluded-windows" +
            " --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion";
        try { Process.Start(new ProcessStartInfo(chrome, flags) { UseShellExecute = false }); }
        catch (Exception e) { return "Pencere açılamadı: " + e.Message; }
        for (int i = 0; i < 60; i++)
        {
            Thread.Sleep(500);
            IntPtr found = Win.Find(title, contains);
            if (found != IntPtr.Zero) { Thread.Sleep(300); Win.Place(found, x, y, w, h); break; }
        }
        return null;
    }

    static string OpenGame()
    {
        int sw = Screen.PrimaryScreen.Bounds.Width;
        return OpenWindow("http://localhost:" + port + "/", GameTitle, false, Math.Max(0, sw - 1280), 0, 574, 1032);
    }

    static string OpenPresenter()
    {
        if (!File.Exists(PresenterFile())) return null; // no model file: no presenter
        int sw = Screen.PrimaryScreen.Bounds.Width;
        return OpenWindow("http://localhost:" + port + "/?sunucu", PresenterTitle, false, Math.Max(0, sw - 640), 0, 436, 589);
    }

    static string OpenAdmin()
    {
        Rectangle area = Screen.PrimaryScreen.WorkingArea;
        return OpenWindow("http://localhost:" + port + "/admin/", AdminTitle, true, 40, 20, Math.Min(1400, area.Width - 120), Math.Min(1000, area.Height - 60));
    }

    /// <summary>Everything, in order: server, the game's window first (it starts the browser with the right flags), the presenter, the panel.</summary>
    static string Boot()
    {
        string problem = EnsureServer();
        if (problem != null) return problem;
        string a = OpenGame();
        string b = OpenPresenter();
        string c = OpenAdmin();
        return a ?? b ?? c;
    }

    // ---- tray --------------------------------------------------------------------------------

    Launcher()
    {
        statusItem = new ToolStripMenuItem("Sunucu: başlatılıyor…");
        statusItem.Enabled = false;
        startItem = new ToolStripMenuItem("Sunucuyu başlat", null, delegate { Background(delegate { string p = EnsureServer(); if (p != null) Warn(p); }); });
        ContextMenuStrip menu = new ContextMenuStrip();
        menu.Items.Add(statusItem);
        menu.Items.Add(startItem);
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Yönetim panelini aç", null, delegate { Background(delegate { Report(Ensure(OpenAdmin)); }); });
        menu.Items.Add("Oyun (yayın) penceresini aç", null, delegate { Background(delegate { Report(Ensure(OpenGame)); }); });
        menu.Items.Add("Yapay zekâ sunucu penceresini aç", null, delegate { Background(delegate { Report(Ensure(OpenPresenter)); }); });
        menu.Items.Add(new ToolStripSeparator());
        menu.Items.Add("Çıkış", null, delegate { Quit(); });

        tray = new NotifyIcon();
        try { tray.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { tray.Icon = SystemIcons.Application; }
        tray.Text = "Empire Live";
        tray.ContextMenuStrip = menu;
        tray.Visible = true;
        tray.DoubleClick += delegate { Background(delegate { Report(Ensure(OpenAdmin)); }); };

        // the keeper: every second a minimized broadcast window is brought back (a minimized window cannot be captured)
        keeper = new System.Windows.Forms.Timer();
        keeper.Interval = 1000;
        keeper.Tick += delegate
        {
            IntPtr game = Win.Find(GameTitle, false);
            if (game != IntPtr.Zero) Win.Restore(game);
            IntPtr presenter = Win.Find(PresenterTitle, false);
            if (presenter != IntPtr.Zero) Win.Restore(presenter);
            if (++tick % 3 == 0) Background(delegate { serverUp = Healthy(); });
            statusItem.Text = serverUp ? "Sunucu: çalışıyor (kapı " + port + ")" : "Sunucu: kapalı";
            startItem.Visible = !serverUp;
        };
        keeper.Start();

        Background(delegate
        {
            string problem = Boot();
            if (problem != null) { Warn(problem); return; }
            tray.ShowBalloonTip(3000, "Empire Live", "Sunucu ve pencereler hazır. TikTok'a bağlanmak için panelden “Bağlan”a basın.", ToolTipIcon.Info);
        });
    }

    delegate string Opener();

    static string Ensure(Opener open)
    {
        string problem = EnsureServer();
        return problem ?? open();
    }

    static void Report(string problem)
    {
        if (problem != null) Warn(problem);
    }

    static void Background(ThreadStart work)
    {
        Thread t = new Thread(work);
        t.IsBackground = true;
        t.Start();
    }

    void Quit()
    {
        bool ours = serverProcess != null && !serverProcess.HasExited;
        if (ours)
        {
            DialogResult answer = MessageBox.Show(
                "Oyun sunucusu da kapatılsın mı?\r\n\r\nEvet: sunucu kapanır (kayıt 10 saniyede bir alınır, en çok son birkaç saniye gider).\r\nHayır: yalnız bu program kapanır, sunucu çalışmaya devam eder.",
                "Empire Live", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            if (answer == DialogResult.Cancel) return;
            if (answer == DialogResult.Yes) StopServer();
        }
        keeper.Stop();
        tray.Visible = false;
        tray.Dispose();
        ExitThread();
    }
}
