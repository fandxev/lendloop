#!/bin/sh
# run on the VPS after `next build` in /opt/lendloop/build. copies the standalone server in place and restarts it
set -e
cd /opt/lendloop/build
sudo rm -rf /opt/lendloop/app.new
sudo cp -r .next/standalone /opt/lendloop/app.new
sudo cp -r .next/static /opt/lendloop/app.new/.next/static
sudo cp -r public /opt/lendloop/app.new/public
sudo chown -R root:root /opt/lendloop/app.new
sudo rm -rf /opt/lendloop/app.old
[ -d /opt/lendloop/app ] && sudo mv /opt/lendloop/app /opt/lendloop/app.old
sudo mv /opt/lendloop/app.new /opt/lendloop/app
sudo chown root:lendloop /opt/lendloop/next.env && sudo chmod 640 /opt/lendloop/next.env
sudo systemctl restart lendloop-web
