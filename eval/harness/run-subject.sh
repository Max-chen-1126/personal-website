#!/bin/bash
# run-subject.sh <cond> <task> <runId>
EV=/private/tmp/claude-501/s/877002550347/scratchpad/ablation
cond=$1; task=$2; id=$3; d=$EV/runs/$id
rm -rf $d; mkdir -p $d; cp -R $EV/trees/$cond/. $d/
cp -c -R /Users/max/development/personal-website/node_modules $d/node_modules
cd $d && git init -q && git add -A && git -c user.name=dev -c user.email=dev@example.com commit -q -m init
prompt=$(node -e "console.log(require('$EV/harness/tasks.json')['$task'])")
start=$(date +%s)
env -i HOME=$HOME PATH=$PATH USER=$USER LANG=en_US.UTF-8 TERM=xterm-256color claude -p "$prompt" --model opus --setting-sources project --disable-slash-commands --strict-mcp-config \
  --no-session-persistence --output-format stream-json --verbose --permission-mode acceptEdits --permission-prompts none \
  --disallowedTools WebFetch WebSearch Agent Task \
  --allowedTools Read Edit Write Glob Grep TodoWrite "Bash(npm run:*)" "Bash(npx astro:*)" "Bash(node:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(head:*)" "Bash(grep:*)" "Bash(find:*)" "Bash(git status:*)" "Bash(git diff:*)" "Bash(git log:*)" "Bash(mkdir:*)" "Bash(wc:*)" \
  > $EV/logs/$id.jsonl 2> $EV/logs/$id.err
echo $(( $(date +%s) - start )) > $EV/logs/$id.secs
git -C $d add -A -N . ; git -C $d diff -- . ':(exclude)node_modules' ':(exclude)dist' > $EV/logs/$id.diff
node $EV/harness/probe.mjs $d $task > $EV/logs/$id.probe.json 2>$EV/logs/$id.probe.err
echo done $id
