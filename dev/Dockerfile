FROM node:22-bookworm

ARG NODEBB_VERSION=v4.16.9

WORKDIR /usr/src/app

RUN git clone --depth 1 -b ${NODEBB_VERSION} https://github.com/NodeBB/NodeBB.git . \
    && cp install/package.json package.json \
    && npm install --omit=dev \
    && npm cache clean --force

COPY entrypoint.sh /entrypoint.sh
RUN sed -i 's/\r$//' /entrypoint.sh && chmod +x /entrypoint.sh

EXPOSE 4567
ENTRYPOINT ["/entrypoint.sh"]
