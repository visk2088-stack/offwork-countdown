Option Explicit
' Silent launcher for the source version.
' Run "npm install" in the Windows folder before using this script.
Dim fso, shell, root, exePath
Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
exePath = root & "\node_modules\electron\dist\electron.exe"

If Not fso.FileExists(exePath) Then
  MsgBox "Electron dependencies are not installed." & vbCrLf & vbCrLf & _
         "Run this in the Windows folder first:" & vbCrLf & "npm install", _
         vbExclamation, "OffWork Countdown"
  WScript.Quit 1
End If

shell.Environment("Process")("ELECTRON_RUN_AS_NODE") = ""
shell.CurrentDirectory = root
shell.Run """" & exePath & """ """ & root & """", 0, False
