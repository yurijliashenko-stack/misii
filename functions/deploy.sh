#!/bin/bash
# Розгортання функції сповіщень. Використання: bash deploy.sh <VAPID_PRIVATE>
set -e
gcloud config set project misii-dlia-dvokh -q
gcloud services enable cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com eventarc.googleapis.com artifactregistry.googleapis.com pubsub.googleapis.com --quiet
rm -rf ~/misii && git clone -q --depth 1 https://github.com/yurijliashenko-stack/misii ~/misii && cd ~/misii/functions
gcloud functions deploy missionPush --gen2 --runtime=nodejs22 --region=europe-west1 --source=. --entry-point=missionPush \
  --trigger-event-filters=type=google.firebase.database.ref.v1.written \
  --trigger-event-filters=instance=misii-dlia-dvokh-default-rtdb \
  --trigger-event-filters-path-pattern='ref=couples/{code}/{kind}/{id}' \
  --trigger-location=europe-west1 --memory=256Mi --max-instances=2 \
  --set-env-vars=DB_URL=https://misii-dlia-dvokh-default-rtdb.europe-west1.firebasedatabase.app,VAPID_PUBLIC=BHCX-pu8zqHBDXN5fo-c6b1asiN8PYYQRkbmDsBccL563tiAqpi1WlQlclF8Njy4IXDlYHrfIyntE7ViXzL9r8I,VAPID_PRIVATE=$1 --quiet
echo DEPLOY_DONE
