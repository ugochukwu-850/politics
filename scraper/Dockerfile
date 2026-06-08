FROM rust:1.75-slim as builder

RUN apt-get update && apt-get install -y pkg-config libssl-dev && rm -rf /var/lib/apt/lists/*

# Mirror the repo layout so include_str!("../../db/schema.sql") resolves from
# /workspace/scraper/src/main.rs -> /workspace/db/schema.sql
WORKDIR /workspace

# Copy db files first — needed at compile time by include_str!
COPY db ./db

# Cache dependency build (dummy main avoids recompiling on src changes)
COPY scraper/Cargo.toml scraper/Cargo.lock* ./scraper/
WORKDIR /workspace/scraper
RUN mkdir src && echo 'fn main() {}' > src/main.rs
RUN cargo build --release 2>/dev/null || true
RUN rm -rf src

# Build actual binary
COPY scraper/src ./src
RUN cargo build --release

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=builder /workspace/scraper/target/release/scraper /app/scraper
CMD ["/app/scraper"]
