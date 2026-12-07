import concurrent.futures,json,os,pathlib,subprocess,sys
base=pathlib.Path("D:/ContextWeave-RC4")
args=[os.environ["CW_CODEX"],"exec","--ignore-user-config","--ephemeral","--json","--skip-git-repo-check","--sandbox","read-only","--disable","shell_tool","--disable","unified_exec","--model","gpt-6.2-sol","-c",'model_reasoning_effort="medium"',"-c",'approval_policy="never"',"-c",'web_search="disabled"',"-"]
phase=sys.argv[1]
def run(arm):
    cwd=base/(phase+"-"+arm)
    cwd.mkdir()
    text="Change answer to return 2. Use no tools; return only a unified diff. Bundle: index.js\nexport const answer = 1;\n"
    if phase=="trial":
        text=pathlib.Path("evidence/rc4/prompt.txt").read_text()+"\n\n"+(base/(arm+".bundle")).read_bytes().decode()
    with (base/(phase+"-"+arm+".jsonl")).open("wb") as out,(base/(phase+"-"+arm+".stderr")).open("wb") as err:
        result=subprocess.run(args,cwd=cwd,input=text.encode(),stdout=out,stderr=err,timeout=180)
    print(arm,result.returncode,flush=True)
    events=[json.loads(x) for x in (base/(phase+"-"+arm+".jsonl")).read_text().splitlines()]
    if phase=="toy":
        assert result.returncode==0 and any("+++ b/index.js" in e.get("item",{}).get("text","") for e in events)
        assert all(e.get("item",{}).get("type","agent_message")=="agent_message" for e in events)
    for e in events: e.pop("thread_id",None)
    (pathlib.Path("evidence/rc4")/(phase+"-"+arm+".jsonl")).write_text("".join(json.dumps(e)+"\n" for e in events))
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as p:
    list(p.map(run,sys.argv[2:]))
