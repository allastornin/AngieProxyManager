import * as api from "./base";

export async function toggleDeadHost(id: number, enabled: boolean): Promise<boolean> {
	return await api.post({
		url: `/angie/dead-hosts/${id}/${enabled ? "enable" : "disable"}`,
	});
}
