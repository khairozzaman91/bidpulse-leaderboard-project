package utils

import (
	"crypto/hmac"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
)

func HashWithSalt(value string, salt string) string {
	sum := sha256.Sum256([]byte(value + ":" + salt))
	return hex.EncodeToString(sum[:])
}

func ComputeHMACSHA256Hex(payload []byte, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(payload)
	return hex.EncodeToString(mac.Sum(nil))
}

func VerifyHMACSHA256Hex(payload []byte, signatureHex string, secret string) bool {
	expected := ComputeHMACSHA256Hex(payload, secret)
	if len(expected) != len(signatureHex) {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(expected), []byte(signatureHex)) == 1
}