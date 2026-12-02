#!/bin/sh
# Puts web/ online on AWS (S3 + CloudFront, see docs/aws.md), or previews / switches it off.
#   tools/deploy.sh            build, deploy the stack, upload the site, refresh the CDN cache
#   tools/deploy.sh diff       show what would change in AWS, deploy nothing
#   tools/deploy.sh synth      just build the CloudFormation template locally
#   tools/deploy.sh offline    switch the site off (the files and the URL stay; visitors get an error)
#   tools/deploy.sh --with-audio   also publish your own web/audio/theme.mp3 (opt-in: see docs/aws.md). A plain deploy removes it again.
# Needs Docker (for the CDK) and the AWS CLI, both using your AWS credentials (~/.aws).
set -eu
cd "$(dirname "$0")/.."
WITH_AUDIO=0; REST=""
for a in "$@"; do case "$a" in --with-audio) WITH_AUDIO=1 ;; *) REST="$REST $a" ;; esac; done
set -- $REST
MODE="${1:-deploy}"
export AWS_DEFAULT_REGION=us-east-1 AWS_REGION=us-east-1

[ -f .local/deploy.json ] || { echo "Missing .local/deploy.json. Create it (it is git-ignored):"; echo "  mkdir -p .local && echo '{\"notifyEmail\": \"you@example.com\"}' > .local/deploy.json"; exit 1; }
python3 tools/build_data.py --check >/dev/null || { echo "build_data.py found errors"; exit 1; }

# Stage exactly what goes online: web/ without the dev-only scene lab, and without the theme song unless you asked for it
AUDIO_EXCLUDE="--exclude audio"; AUDIO_TYPES=""
if [ "$WITH_AUDIO" = 1 ]; then
  ls web/audio/theme.* >/dev/null 2>&1 || { echo "--with-audio: there is no web/audio/theme.mp3 (or .m4a/.ogg/.wav)"; exit 1; }
  echo "NOTE: --with-audio publishes your copy of the theme song. Anyone who has the link can play and download it."
  if [ "$MODE" = deploy ] && [ -t 0 ]; then printf "Publish it? Type yes: "; read -r A; [ "$A" = yes ] || { echo aborted; exit 1; }; fi
  AUDIO_EXCLUDE=""; AUDIO_TYPES="-o -name theme.mp3 -o -name theme.m4a -o -name theme.ogg -o -name theme.wav"
fi
rm -rf .local/site && mkdir -p .local/site
rsync -a $AUDIO_EXCLUDE --exclude lab.html --exclude src/lab.js --exclude src/gifrec.js --exclude .DS_Store --exclude .gitkeep web/ .local/site/
# Only these kinds of file may be published
BAD=$(find .local/site -type f ! \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.json' -o -name '*.geojson' -o -name '*.jpg' -o -name '*.png' -o -name '*.txt' -o -name LICENSE $AUDIO_TYPES \))
[ -z "$BAD" ] || { echo "Refusing to publish these files:"; echo "$BAD"; exit 1; }

[ -d infra/node_modules ] || tools/cdk.sh --npm install --silent
tools/cdk.sh --npm run --silent typecheck

case "$MODE" in
  synth|diff) tools/cdk.sh "$MODE" ;;
  deploy|offline)
    CTX=""; [ "$MODE" = offline ] && CTX="-c enabled=false"
    tools/cdk.sh deploy Westeros --outputs-file /work/.local/outputs.json $CTX
    out() { python3 -c "import json;print(json.load(open('.local/outputs.json'))['Westeros']['$1'])"; }
    if [ "$MODE" = deploy ]; then
      BUCKET=$(out BucketName)
      aws s3 sync .local/site "s3://$BUCKET" --delete --exclude '*.geojson' --cache-control 'public, max-age=300' --no-progress
      aws s3 sync .local/site "s3://$BUCKET" --exclude '*' --include '*.geojson' --content-type application/geo+json --cache-control 'public, max-age=300' --no-progress
      aws cloudfront create-invalidation --distribution-id "$(out DistributionId)" --paths '/*' >/dev/null
      echo; echo "Online: $(out Url)"
      [ "$WITH_AUDIO" = 1 ] && echo "Theme song: published." || echo "Theme song: not published (use --with-audio)."
    else
      echo; echo "Switched off. Run tools/deploy.sh to switch it back on."
    fi ;;
  *) sed -n 2,8p "$0"; exit 2 ;;
esac
