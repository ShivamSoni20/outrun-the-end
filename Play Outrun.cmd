@echo off
setlocal
pushd "%~dp0"
call npm.cmd run play
if errorlevel 1 pause
popd
