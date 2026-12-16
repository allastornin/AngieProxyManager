import * as api from "./base";
import type { CertificateExpansion } from "./expansions";
import type { Certificate } from "./models";

export async function getCertificates(expand?: CertificateExpansion[], params = {}): Promise<Certificate[]> {
	return await api.get({
		url: "/angie/certificates",
		params: {
			expand: expand?.join(","),
			...params,
		},
	});
}
