package domain

import "errors"

var (
	ErrInvalidBidAmount   = errors.New("bid amount does not meet minimum requirement")
	ErrOutbidInsufficient = errors.New("to take #1 spot, bid must be at least $5 higher than current #1")
	ErrListingNotFound    = errors.New("listing not found")
	ErrDuplicateWebhook   = errors.New("payment webhook already processed")
	ErrInvalidSignature   = errors.New("invalid webhook signature")
	ErrAlreadyBoosted     = errors.New("you have already boosted this product today")
	ErrUnsafeURL          = errors.New("url points to restricted or private network")
	ErrInvalidCategory    = errors.New("invalid product category")
)