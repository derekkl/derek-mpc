#!/bin/bash
set -e

APP_NAME="derek-mpc"
REPO="https://github.com/derekkl/derek-mpc"

echo "==> Deploying $APP_NAME to OpenShift..."

# Check we're logged in
if ! oc whoami &>/dev/null; then
  echo "ERROR: Not logged in to OpenShift. Run 'oc login' first."
  exit 1
fi

# If app already exists, just trigger a new build from latest code
if oc get bc/$APP_NAME &>/dev/null; then
  echo "==> App exists, triggering rebuild..."
  oc start-build $APP_NAME --follow
else
  echo "==> Creating app from $REPO..."
  oc new-app --name=$APP_NAME nginx~$REPO
  echo "==> Waiting for first build..."
  oc logs -f bc/$APP_NAME
  echo "==> Exposing route..."
  oc create route edge --service=$APP_NAME
fi

echo ""
echo "==> Done! App URL:"
oc get route $APP_NAME --template='https://{{.spec.host}}'
echo ""
