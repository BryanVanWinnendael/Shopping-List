@echo off

for %%s in (api-gateway logs notifications products recipes storage) do (
    echo Starting %%s...
    pushd %%s
    start /b air -c ../.air.toml
    popd
)

echo All services started in this terminal.
pause
