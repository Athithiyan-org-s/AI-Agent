FROM rust:1.92-slim AS build
WORKDIR /src
COPY Cargo.toml ./
COPY src ./src
RUN cargo build --release
FROM debian:trixie-slim
COPY --from=build /src/target/release/thinkframe-tool-sandbox /usr/local/bin/thinkframe-tool-sandbox
USER 65532:65532
ENTRYPOINT ["/usr/local/bin/thinkframe-tool-sandbox"]
