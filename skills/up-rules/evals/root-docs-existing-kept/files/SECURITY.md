# Security

Every request must carry a bearer token, which the server compares with the `API_TOKEN` environment variable. The check lives in `src/auth.js`, and requests that fail it receive a 401 response.
