@echo off
setlocal
pushd "%~dp0" || exit /b 1
call yarn build %*
set "build_exit=%ERRORLEVEL%"
popd
exit /b %build_exit%
