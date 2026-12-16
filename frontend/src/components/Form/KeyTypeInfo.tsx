import { T } from "src/locale";

/**
 * Let's Encrypt certificates are always issued with an ECDSA P-384 key.
 */
export function KeyTypeInfo() {
	return (
		<div className="mb-3">
			<span className="form-label">
				<T id="certificates.key-type" />
			</span>
			<div className="form-control-plaintext fw-bold">
				<T id="certificates.key-type-ecdsa" />
			</div>
			<small className="form-text text-muted">
				<T id="certificates.key-type-description" />
			</small>
		</div>
	);
}
