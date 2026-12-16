import { IconAlertTriangle } from "@tabler/icons-react";
import { T } from "src/locale";
import styles from "./DNSProviderFields.module.css";

interface Props {
	showBoundaryBox?: boolean;
}

/**
 * DNS-01 with Angie's ACME module: Angie answers the CA's DNS queries itself,
 * so the _acme-challenge name of every domain must be delegated to this server.
 */
export function DNSProviderFields({ showBoundaryBox = false }: Props) {
	return (
		<div className={showBoundaryBox ? styles.dnsChallengeWarning : undefined}>
			<p className="text-warning">
				<IconAlertTriangle size={16} className="me-1" />
				<T id="certificates.dns.warning" />
			</p>
			<p className="mb-2">
				<T id="certificates.dns.delegation" />
			</p>
			<pre className="mb-2">
				{"_acme-challenge.example.com.  IN  NS  apm.example.com.\napm.example.com.              IN  A   203.0.113.10"}
			</pre>
			<small className="text-muted">
				<T id="certificates.dns.port-note" />
			</small>
		</div>
	);
}
