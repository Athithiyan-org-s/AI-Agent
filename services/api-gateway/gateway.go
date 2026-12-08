package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const maxResponse = 2 * 1024 * 1024

var workspaceRoute = regexp.MustCompile(`^/v1/workspaces/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}(/members|/activity|/usage|/gemini-connection)?package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const maxResponse = 2 * 1024 * 1024

var workspaceRoute = regexp.MustCompile(`^/v1/workspaces/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})
var organizationRoute = regexp.MustCompile(`^/v1/organizations/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/activitypackage main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const maxResponse = 2 * 1024 * 1024

var workspaceRoute = regexp.MustCompile(`^/v1/workspaces/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}(/members|/activity|/usage|/gemini-connection)?package main

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"mime"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strconv"
	"strings"
	"time"
)

const maxResponse = 2 * 1024 * 1024

var workspaceRoute = regexp.MustCompile(`^/v1/workspaces/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})
)
var bearerToken = regexp.MustCompile(`^[A-Za-z0-9._-]+$`)

type gateway struct {
	origin   *url.URL
	client   *http.Client
	inFlight chan struct{}
	deadline time.Duration
}

// This transitional ingress is deliberately local-only. It does not grant
// authorization, access credentials, or expose write/inference endpoints.
func localAddress(address string) bool {
	host, port, err := net.SplitHostPort(address)
	if err != nil || (host != "127.0.0.1" && host != "::1") {
		return false
	}
	n, err := strconv.Atoi(port)
	return err == nil && n > 0 && n <= 65535 && strconv.Itoa(n) == port
}

func newGateway(origin string, limit int, deadline time.Duration) (*gateway, error) {
	u, err := url.Parse(origin)
	if err != nil || u.Scheme != "http" || u.User != nil || !localAddress(u.Host) ||
		(u.Path != "" && u.Path != "/") || u.RawPath != "" || u.RawQuery != "" ||
		u.ForceQuery || u.Fragment != "" || u.RawFragment != "" || u.Opaque != "" {
		return nil, errors.New("upstream must be a fixed loopback HTTP origin")
	}
	if limit < 1 || limit > 128 || deadline <= 0 || deadline > 30*time.Second {
		return nil, errors.New("invalid gateway limits")
	}
	transport := &http.Transport{
		DialContext:        (&net.Dialer{Timeout: 2 * time.Second}).DialContext,
		DisableCompression: true, MaxConnsPerHost: limit,
		MaxIdleConns: limit, MaxIdleConnsPerHost: limit,
		IdleConnTimeout: 30 * time.Second, ResponseHeaderTimeout: deadline,
	}
	return &gateway{
		origin: u, inFlight: make(chan struct{}, limit), deadline: deadline,
		client: &http.Client{Transport: transport, CheckRedirect: func(*http.Request, []*http.Request) error {
			return http.ErrUseLastResponse
		}},
	}, nil
}

func writeJSON(w http.ResponseWriter, status int, body string) {
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(status)
	_, _ = io.WriteString(w, body)
}

func callerBearer(r *http.Request) (string, bool) {
	values := r.Header.Values("Authorization")
	if len(values) != 1 || !strings.HasPrefix(values[0], "Bearer ") || len(values[0]) > 8192 {
		return "", false
	}
	return values[0], bearerToken.MatchString(strings.TrimPrefix(values[0], "Bearer "))
}

func (g *gateway) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		w.Header().Set("Allow", "GET")
		writeJSON(w, http.StatusMethodNotAllowed, `{"error":"METHOD_NOT_ALLOWED"}`)
		return
	}
	if r.URL.IsAbs() || r.URL.Host != "" || r.URL.RawPath != "" || len(r.URL.RawQuery) > 2048 ||
		r.URL.ForceQuery || r.ContentLength != 0 || len(r.TransferEncoding) != 0 {
		writeJSON(w, http.StatusBadRequest, `{"error":"INVALID_REQUEST"}`)
		return
	}
	path := r.URL.Path
	if path == "/health" && r.URL.RawQuery == "" {
		writeJSON(w, http.StatusOK, `{"status":"ok"}`)
		return
	}
	ready := path == "/ready"
	if !ready && path != "/v1/profile" && path != "/v1/workspaces" && path != "/v1/dashboard/summary" && path != "/v1/models/preferences" && !workspaceRoute.MatchString(path) && !organizationRoute.MatchString(path) {
		writeJSON(w, http.StatusNotFound, `{"error":"NOT_FOUND"}`)
		return
	}
	query, err := boundedReadQuery(path, r.URL.RawQuery)
	if err != nil {
		writeJSON(w, http.StatusBadRequest, `{"error":"INVALID_REQUEST"}`)
		return
	}
	var auth string
	if !ready {
		var ok bool
		auth, ok = callerBearer(r)
		if !ok {
			writeJSON(w, http.StatusUnauthorized, `{"error":"UNAUTHORIZED"}`)
			return
		}
	}
	select {
	case g.inFlight <- struct{}{}:
		defer func() { <-g.inFlight }()
	default:
		writeJSON(w, http.StatusServiceUnavailable, `{"error":"CAPACITY_EXHAUSTED"}`)
		return
	}
	ctx, cancel := context.WithTimeout(r.Context(), g.deadline)
	defer cancel()
	target := *g.origin
	target.Path = path
	target.RawQuery = query
	upstream, err := http.NewRequestWithContext(ctx, http.MethodGet, target.String(), nil)
	if err != nil {
		writeJSON(w, http.StatusBadGateway, `{"error":"CORE_UNAVAILABLE"}`)
		return
	}
	if !ready {
		// Forward only the caller bearer. The Python core authenticates and
		// enforces all domain authorization. Never trust forwarded identities.
		upstream.Header.Set("Authorization", auth)
	}
	upstream.Header.Set("Accept", "application/json")
	response, err := g.client.Do(upstream)
	if err != nil {
		status := http.StatusBadGateway
		if ready || errors.Is(ctx.Err(), context.DeadlineExceeded) {
			status = http.StatusServiceUnavailable
		}
		writeJSON(w, status, `{"error":"CORE_UNAVAILABLE"}`)
		return
	}
	defer response.Body.Close()
	if ready {
		if response.StatusCode != http.StatusOK {
			writeJSON(w, http.StatusServiceUnavailable, `{"status":"unavailable"}`)
			return
		}
		writeJSON(w, http.StatusOK, `{"status":"ready"}`)
		return
	}
	if response.StatusCode != http.StatusOK {
		switch response.StatusCode {
		case 400, 401, 403, 404, 409, 422, 429, 503:
			writeJSON(w, response.StatusCode, `{"error":"CORE_REQUEST_DENIED"}`)
		default:
			writeJSON(w, http.StatusBadGateway, `{"error":"CORE_UNAVAILABLE"}`)
		}
		return
	}
	media, _, err := mime.ParseMediaType(response.Header.Get("Content-Type"))
	if err != nil || media != "application/json" || response.ContentLength > maxResponse {
		writeJSON(w, http.StatusBadGateway, `{"error":"INVALID_CORE_RESPONSE"}`)
		return
	}
	body, err := io.ReadAll(io.LimitReader(response.Body, maxResponse+1))
	if err != nil || len(body) > maxResponse || !json.Valid(body) {
		writeJSON(w, http.StatusBadGateway, `{"error":"INVALID_CORE_RESPONSE"}`)
		return
	}
	writeJSON(w, http.StatusOK, string(body))
}
