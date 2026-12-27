data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

# Honor per-file Cache-Control. Fleet and alerts stay at 5 seconds,
# while weather, dimensions, fares and stats can use their full 5 minutes.
resource "aws_cloudfront_cache_policy" "data_short" {
  name        = "wsf-data-short"
  min_ttl     = 0
  default_ttl = 5
  max_ttl     = 300

  parameters_in_cache_key_and_forwarded_to_origin {
    cookies_config {
      cookie_behavior = "none"
    }
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
    enable_accept_encoding_gzip   = true
    enable_accept_encoding_brotli = true
  }
}

# CORS (public data/assets, enables localhost dev and MapLibre cross-origin
# glyph/sprite fetches) + the security headers the managed
# SecurityHeadersPolicy provides. Shared by /data/* and /assets/*.
resource "aws_cloudfront_response_headers_policy" "data_cors" {
  name = "wsf-data-cors"

  cors_config {
    access_control_allow_credentials = false
    origin_override                  = true

    access_control_allow_headers {
      items = ["*"]
    }
    access_control_allow_methods {
      items = ["GET", "HEAD"]
    }
    access_control_allow_origins {
      items = ["*"]
    }
  }

  security_headers_config {
    content_type_options {
      override = true
    }
    frame_options {
      frame_option = "DENY"
      override     = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
    strict_transport_security {
      access_control_max_age_sec = 31536000
      override                   = true
    }
    xss_protection {
      mode_block = true
      protection = true
      override   = true
    }
  }
}

# AWS's Managed-SecurityHeadersPolicy - which this replaced - carries
# HSTS, nosniff, frame-options and referrer-policy but NO
# Content-Security-Policy. CSP is what makes an
# injected string inert rather than executable, and this site does render
# upstream-authored text (WSDOT terminal and vessel names, NWS values,
# alert prose). Those sinks are escaped as of 2026-08-23, but escaping is
# a property every future edit has to preserve; CSP is the net underneath.
#
# script-src keeps 'unsafe-inline': a static export has no request-time
# nonce, and Next inlines its RSC payload as <script> on every page. So
# this does not stop injected inline script. What it DOES stop is the part
# that turns an injection into a breach - connect-src bounds where anything
# can be sent, so a stolen Cognito token has nowhere to go; script-src
# blocks pulling a remote payload; base-uri and object-src close two
# classic escapes; frame-ancestors stops clickjacking the alerts UI.
#
# The map style, glyph and sprite URLs are absolute (config.ts), so the
# site's own origin is named explicitly rather than left to 'self' - same
# thing in production, but it makes the dependency visible and lets the
# policy be verified against a local build.
#
# worker-src blob: is LOAD-BEARING - MapLibre runs its tile parser in a
# blob worker and the map is blank without it. Verified against the built
# export before shipping, not after.
locals {
  csp = join("; ", [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://${var.domain_name} https://tiles.openfreemap.org https://s3.amazonaws.com",
    "font-src 'self'",
    "connect-src 'self' https://${var.domain_name} https://api.${var.domain_name} https://cognito-idp.us-west-2.amazonaws.com https://tiles.openfreemap.org https://s3.amazonaws.com",
    "worker-src blob:",
    "child-src blob:",
    "frame-src https://${var.domain_name}/measurement.html",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ])
}

resource "aws_cloudfront_response_headers_policy" "site_security" {
  name = "wsf-site-security"

  security_headers_config {
    content_type_options {
      override = true
    }
    frame_options {
      frame_option = "DENY"
      override     = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      override                   = true
    }
    xss_protection {
      mode_block = true
      protection = true
      override   = true
    }
    content_security_policy {
      content_security_policy = local.csp
      override                = true
    }
  }
}

# Only the empty measurement document may load the Google tag. Keep
# the application and its account pages on the original site policy.
resource "aws_cloudfront_response_headers_policy" "measurement" {
  name = "wsf-measurement"

  security_headers_config {
    content_type_options {
      override = true
    }
    frame_options {
      frame_option = "SAMEORIGIN"
      override     = true
    }
    referrer_policy {
      referrer_policy = "no-referrer"
      override        = true
    }
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      override                   = true
    }
    content_security_policy {
      content_security_policy = join("; ", [
        "default-src 'none'",
        "script-src 'unsafe-inline' https://www.googletagmanager.com/gtag/js",
        "connect-src https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com",
        "frame-ancestors 'self'",
        "base-uri 'none'",
        "form-action 'none'",
      ])
      override = true
    }
  }
}

# Site analytics: /v1/events is fronted by this distribution (not called
# directly against the API's own domain) purely so CloudFront resolves
# viewer geography at the edge and forwards it as headers - the
# alternative was a third-party GeoIP lookup, which the feature's whole
# premise is to avoid. Never cached (it's a POST, and every request
# carries a distinct visitor hash + geo).
data "aws_cloudfront_cache_policy" "caching_disabled" {
  name = "Managed-CachingDisabled"
}

# API Gateway custom-domain origins route by Host header. Forwarding the
# viewer's Host makes API Gateway unable to resolve the domain and every
# request 502s at the origin - which silently killed the /v1/events beacon
# from launch until 2026-08-15 (the beacon is fire-and-forget by design, so
# nothing surfaced it).
data "aws_cloudfront_origin_request_policy" "all_viewer_except_host_header" {
  name = "Managed-AllViewerExceptHostHeader"
}

# Canonicalizes every public hostname before routing. CloudFront receives no
# URL fragment, but browsers retain it while following the redirect; paths
# and query values are reconstructed explicitly. Canonical requests then map
# clean URLs onto the static export's file layout.
resource "aws_cloudfront_function" "index_rewrite" {
  name    = "wsf-prod-index-rewrite"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = <<-EOT
    function queryString(query) {
      var parts = [];
      for (var key in query) {
        var values = query[key].multiValue || [query[key]];
        for (var i = 0; i < values.length; i++) {
          parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(values[i].value));
        }
      }
      return parts.join("&");
    }

    function handler(event) {
      var request = event.request;
      var host = request.headers.host.value.toLowerCase();
      if (host === "www.${var.domain_name}") {
        var query = queryString(request.querystring);
        var location = "https://${var.domain_name}" + request.uri + (query ? "?" + query : "");
        return {
          statusCode: 308,
          statusDescription: "Permanent Redirect",
          headers: {
            location: { value: location },
            "cache-control": { value: "public, max-age=300" }
          }
        };
      }

      var uri = request.uri;

      // The rewrite below maps clean URLs onto the static export's file
      // layout, but this function also runs on the /v1/events behavior -
      // the 2026-08-31 cutover attached it to every behavior so every
      // hostname canonicalizes. API paths must reach their origin
      // verbatim: rewriting /v1/events to /v1/events/index.html made API
      // Gateway 404 every beacon for two days, and the custom error page
      // dressed that up as the site 404, so only the
      // events-collection-silent alarm said anything.
      if (uri.startsWith("/v1/")) {
        return request;
      }

      if (uri.endsWith("/")) {
        request.uri = uri + "index.html";
      } else if (!uri.split("/").pop().includes(".")) {
        request.uri = uri + "/index.html";
      }
      return request;
    }
  EOT
}

resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "wsf-prod-site"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "wsf prod site + map assets"
  default_root_object = "index.html"
  price_class         = "PriceClass_100"
  aliases = [
    var.domain_name,
    "www.${var.domain_name}",
  ]

  origin {
    origin_id                = "web"
    domain_name              = aws_s3_bucket.web.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  origin {
    origin_id                = "map-assets"
    domain_name              = aws_s3_bucket.map_assets.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  origin {
    origin_id                = "data"
    domain_name              = aws_s3_bucket.data.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  origin {
    origin_id   = "events-api"
    domain_name = var.events_api_origin_domain

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  dynamic "origin" {
    for_each = var.tiles_origin_domain == null ? [] : [var.tiles_origin_domain]

    content {
      origin_id   = "tiles-fallback"
      domain_name = origin.value

      custom_origin_config {
        http_port              = 80
        https_port             = 443
        origin_protocol_policy = "https-only"
        origin_ssl_protocols   = ["TLSv1.2"]
      }
    }
  }

  default_cache_behavior {
    target_origin_id           = "web"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.site_security.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.index_rewrite.arn
    }
  }

  ordered_cache_behavior {
    path_pattern               = "/measurement.html"
    target_origin_id           = "web"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.measurement.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.index_rewrite.arn
    }
  }

  # Honest 404s (no SPA rewrite): S3+OAC surfaces missing keys as 403.
  custom_error_response {
    error_code         = 403
    response_code      = 404
    response_page_path = "/404.html"
  }

  custom_error_response {
    error_code         = 404
    response_code      = 404
    response_page_path = "/404.html"
  }

  ordered_cache_behavior {
    path_pattern               = "/data/*"
    target_origin_id           = "data"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = aws_cloudfront_cache_policy.data_short.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.data_cors.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.index_rewrite.arn
    }
  }

  dynamic "ordered_cache_behavior" {
    for_each = var.tiles_origin_domain == null ? [] : [1]

    content {
      path_pattern               = "/tiles/*"
      target_origin_id           = "tiles-fallback"
      viewer_protocol_policy     = "redirect-to-https"
      allowed_methods            = ["GET", "HEAD", "OPTIONS"]
      cached_methods             = ["GET", "HEAD"]
      compress                   = true
      cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
      response_headers_policy_id = aws_cloudfront_response_headers_policy.data_cors.id

      function_association {
        event_type   = "viewer-request"
        function_arn = aws_cloudfront_function.index_rewrite.arn
      }
    }
  }

  ordered_cache_behavior {
    path_pattern               = "/v1/events"
    target_origin_id           = "events-api"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS", "PUT", "PATCH", "POST", "DELETE"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_disabled.id
    origin_request_policy_id   = data.aws_cloudfront_origin_request_policy.all_viewer_except_host_header.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.site_security.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.index_rewrite.arn
    }
  }


  ordered_cache_behavior {
    path_pattern               = "/assets/*"
    target_origin_id           = "map-assets"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.data_cors.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.index_rewrite.arn
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.site.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}
