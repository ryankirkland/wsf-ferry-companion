# Connection country data

IP Geolocation by [DB-IP](https://db-ip.com/). The unmodified December 2026
[DB-IP Country Lite](https://db-ip.com/db/download/ip-to-country-lite) database
is distributed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Only the hosted MCP Lambda uses it. It estimates network egress country, never
a rider's location. No address leaves the function for geolocation.

The pinned archive keeps infrastructure builds independent of a rotating download.
Refresh quarterly from https://download.db-ip.com/free/dbip-country-lite-2026-12.mmdb.gz
using the new release month. Compare the decompressed SHA1 to the publisher's
checksum, update the release and checksums here and in the dashboard credit,
then run the MCP tests. The Python reader loads the archive once per worker.

- SHA256 archive `377db6bea7629904eace4bfc84291d1bf9008bc05c71a1b24af2ffa37b10c521`
- SHA1 decompressed `4b021e5c70e810a04ef3eee0eafe85b4b232dd9c`
