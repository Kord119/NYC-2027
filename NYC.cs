using System;
using System.IO;
using System.Diagnostics;
using System.Reflection;
using System.Text;
using System.Windows.Forms;
[assembly: AssemblyTitle("NYC 2027")]
[assembly: AssemblyProduct("NYC 2027")]
[assembly: AssemblyVersion("1.0.0.0")]

static class NYC {
    static string Read(string name) {
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using (var reader = new StreamReader(stream, Encoding.UTF8)) return reader.ReadToEnd();
    }
    [STAThread]
    static int Main(string[] args) {
        try {
            var root = AppDomain.CurrentDomain.BaseDirectory;
            var uri = new Uri(root).AbsoluteUri;
            var html = Read("index.html")
                .Replace("<head>", "<head><base href=\"" + uri.Replace("&", "&amp;").Replace("\"", "&quot;") + "\">")
                .Replace("<link rel=\"stylesheet\" href=\"style.css\">", "<style>" + Read("style.css") + "</style>")
                .Replace("<script src=\"app.js\"></script>", "<script>" + Read("app.js") + "</script>")
                .Replace("<script src=\"wall.js\"></script>", "<script>" + Read("wall.js") + "</script>");
            var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NYC 2027");
            var check = args.Length == 1 && args[0] == "--check";
            if (check) dir = Path.Combine(root, "work");
            Directory.CreateDirectory(dir);
            var file = Path.Combine(dir, "index.html");
            File.WriteAllText(file, html, Encoding.UTF8);
            if (check) return 0;
            foreach (var folder in new[]{Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.LocalApplicationData}) {
                var edge = Path.Combine(Environment.GetFolderPath(folder), @"Microsoft\Edge\Application\msedge.exe");
                if (!File.Exists(edge)) continue;
                Process.Start(edge, "--app=\"" + new Uri(file).AbsoluteUri + "\"");
                return 0;
            }
            Process.Start(new ProcessStartInfo(file){UseShellExecute=true});
            return 0;
        } catch(Exception e) {
            MessageBox.Show(e.Message,"NYC 2027",MessageBoxButtons.OK,MessageBoxIcon.Error);
            return 1;
        }
    }
}
