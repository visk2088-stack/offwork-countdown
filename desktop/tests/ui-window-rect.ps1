param([Parameter(Mandatory=$true)][int]$WidgetProcess)
$ErrorActionPreference = 'Stop'
Add-Type @'
using System;
using System.Runtime.InteropServices;
public class WidgetRect {
    [StructLayout(LayoutKind.Sequential)] public struct Rect { public int left, top, right, bottom; }
    public delegate bool Visitor(IntPtr hwnd, IntPtr param);
    [DllImport("user32.dll")] public static extern bool EnumWindows(Visitor fn, IntPtr arg);
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h,System.Text.StringBuilder buf,int cap);
    static bool Widget(IntPtr h){var s=new System.Text.StringBuilder(256);GetWindowText(h,s,256);return s.ToString()=="\u4e0b\u73ed\u5012\u8ba1\u65f6";}
    [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
    [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
    public static Rect find(uint process) {
        IntPtr prev = SetThreadDpiAwarenessContext(new IntPtr(-4));
        try {
            Rect rect = new Rect(); int count = 0;
            EnumWindows(delegate(IntPtr h,IntPtr p){uint id; GetWindowThreadProcessId(h,out id); if(id==process && IsWindowVisible(h) && Widget(h)){Rect candidate; if(GetWindowRect(h,out candidate) && candidate.right>candidate.left && candidate.bottom>candidate.top){rect=candidate;count++;}} return true;},IntPtr.Zero);
            if(count!=1)throw new Exception("expected exactly one visible widget window, found " + count);
            return rect;
        } finally {SetThreadDpiAwarenessContext(prev);}
    }
}
'@
$r = [WidgetRect]::find($WidgetProcess)
@{left=$r.left;right=$r.right;top=$r.top;bottom=$r.bottom;cx=(($r.left + $r.right)/2)} | ConvertTo-Json -Compress
