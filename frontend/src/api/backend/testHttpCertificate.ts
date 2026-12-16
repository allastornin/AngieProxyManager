import * as api from "./base";

export async function testHttpCertificate(domains: string[]): Promise<Record<string, string>> {
	return await api.post({
		url: "/angie/certificates/test-http",
		preserveResponseKeys: true,
		data: {
			domains,
		},
	});
}
