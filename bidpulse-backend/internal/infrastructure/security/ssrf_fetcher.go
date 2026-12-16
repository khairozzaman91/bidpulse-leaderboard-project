package security

import (
	"bidpulse-backend/internal/domain"
	"context"
	"io"
	"net"
	"net/http"
	"net/url"
	"regexp"
	"strings"
	"time"
)

type SiteMetadata struct {
	FaviconURL      *string
	PreviewImageURL *string
}

type SSRFSafeFetcher struct {
	client *http.Client
}

func NewSSRFSafeFetcher() *SSRFSafeFetcher {
	dialer := &net.Dialer{Timeout: 3 * time.Second}

	transport := &http.Transport{
		DialContext: func(ctx context.Context, network, addr string) (net.Conn, error) {
			host, _, err := net.SplitHostPort(addr)
			if err != nil {
				return nil, err
			}
			ips, err := net.LookupIP(host)
			if err != nil {
				return nil, err
			}
			for _, ip := range ips {
				if isPrivateOrLoopback(ip) {
					return nil, domain.ErrUnsafeURL
				}
			}
			return dialer.DialContext(ctx, network, addr)
		},
	}

	return &SSRFSafeFetcher{
		client: &http.Client{
			Timeout:   5 * time.Second,
			Transport: transport,
			CheckRedirect: func(req *http.Request, via []*http.Request) error {
				if len(via) >= 3 {
					return http.ErrUseLastResponse
				}
				return nil
			},
		},
	}
}

func isPrivateOrLoopback(ip net.IP) bool {
	return ip.IsLoopback() || ip.IsPrivate() || ip.IsLinkLocalUnicast() || ip.IsLinkLocalMulticast() || ip.IsUnspecified()
}

var ogImageRegex = regexp.MustCompile(`(?i)<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']`)

func (f *SSRFSafeFetcher) FetchMetadata(ctx context.Context, rawURL string) SiteMetadata {
	parsed, err := url.Parse(rawURL)
	if err != nil || parsed.Host == "" {
		return SiteMetadata{}
	}

	favicon := parsed.Scheme + "://" + parsed.Host + "/favicon.ico"
	meta := SiteMetadata{FaviconURL: &favicon}

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return meta
	}
	req.Header.Set("User-Agent", "BidPulseBot/1.0")

	resp, err := f.client.Do(req)
	if err != nil {
		return meta
	}
	defer resp.Body.Close()

	bodyBytes, err := io.ReadAll(io.LimitReader(resp.Body, 256*1024))
	if err != nil {
		return meta
	}

	matches := ogImageRegex.FindSubmatch(bodyBytes)
	if len(matches) > 1 {
		ogURL := strings.TrimSpace(string(matches[1]))
		if strings.HasPrefix(ogURL, "http://") || strings.HasPrefix(ogURL, "https://") {
			meta.PreviewImageURL = &ogURL
		}
	}
	return meta
}
