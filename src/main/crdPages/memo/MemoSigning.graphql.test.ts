import { print } from 'graphql';
import { describe, expect, it } from 'vitest';
import {
  CompleteMemoSignatureDocument,
  DocumentSigningDocument,
  MemoSignedCopiesDocument,
  PostBodyFragmentDoc,
  RequestMemoSignatureDocument,
  ResponseCardFragmentDoc,
  VerifyMemoSignatureDocument,
} from '@/core/apollo/generated-v2/apollo-hooks';

const signedCopy =
  /fragment MemoSignedCopy on Attestation\s*\{\s*id\s+status\s+issuedAt\s+issuer\s*\{[^}]*url\s+about\s*\{\s*displayName\s*\}\s*\}\s*payloadFile\s*\{\s*id\s+url\s*\}/s;

describe('document signing GraphQL contracts (spec 027 contracts/graphql.md)', () => {
  it('requests one signature: the pending attestation, its preview and the consent URL (FR-041)', () => {
    expect(print(RequestMemoSignatureDocument)).toMatch(
      /requestSignature\(subject: \$subject\)\s*\{\s*attestation\s*\{\s*id\s+status\s*\}\s*preview\s*\{\s*id\s+url\s*\}\s*redirectUrl\s+expiresAt/s
    );
  });

  it('completes the attempt and lists the signed copies as the same row: signer, signed date, PDF (FR-042, FR-043)', () => {
    expect(print(CompleteMemoSignatureDocument)).toMatch(
      /completeSignature\(attestation: \$attestation\)\s*\{\s*\.\.\.MemoSignedCopy/s
    );
    expect(print(CompleteMemoSignatureDocument)).toMatch(signedCopy);
    expect(print(MemoSignedCopiesDocument)).toMatch(
      /node\(id: \$document\)[\s\S]*attestations\s*\{\s*\.\.\.MemoSignedCopy/s
    );
    expect(print(MemoSignedCopiesDocument)).toMatch(signedCopy);
  });

  it('verifies through verifyAttestation and reads its recorded answer (FR-043)', () => {
    expect(print(VerifyMemoSignatureDocument)).toMatch(
      /verifyAttestation\(id: \$id\)\s*\{\s*id\s+verification\s+verifiedAt\s*\}/s
    );
  });

  it('gates Sign on the served verdict and counts the copies by id only, never reading their PDFs (FR-040, FR-043)', () => {
    expect(print(DocumentSigningDocument)).toMatch(/can\s*\{\s*sign\s*\}\s*attestations\s*\{\s*id\s*status\s*\}/s);
    expect(print(PostBodyFragmentDoc)).toMatch(/attestations\s*\{\s*id\s*status\s*\}/);
    expect(print(ResponseCardFragmentDoc)).toMatch(/attestations\s*\{\s*id\s*status\s*\}/);
  });
});
