# Local setup

## Requirements

Java 21, Node 22 and Docker. Windows works through WSL 2.

## Install

1. Clone the repository.
2. Copy `.env.example` to `.env`.
3. Run `make up`. The first run downloads the images and takes about ten minutes.

```bash
# This comment looks like a heading, but it is code
make up
```

## Sample data

Run `make seed` to create 50 orders and three couriers. Running it twice does not duplicate anything.

## Troubleshooting

### Port already in use

Another program holds port 8080. Set `HARBOR_PORT` in `.env` to a free number and start again.

### The database refuses the connection

Wait for the health check to turn green. If it stays red after two minutes, run `make reset`, which erases the local database.
