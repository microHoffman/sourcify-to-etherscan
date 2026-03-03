FROM node:20-slim

WORKDIR /work

RUN npm install -g sourcify-to-etherscan

ENTRYPOINT ["sourcify-to-etherscan"]
