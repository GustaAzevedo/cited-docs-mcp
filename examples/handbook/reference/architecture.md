# Architecture

## Overview

Three services share no database: orders, couriers and notifications. They talk through events.

## Why events instead of direct calls

A courier outage must not stop new orders. The price is that screens can be a few seconds behind.

## Outbox

An order and its event are saved in the same transaction. A worker publishes the event later, so nothing is lost when the broker is down. Consumers must accept the same event twice.

## Choosing PostgreSQL

The team already operated it, and exclusion constraints keep a courier from having two deliveries at the same time.
