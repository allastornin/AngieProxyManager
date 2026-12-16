import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import EasyModal from "ez-modal-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { showDNSCertificateModal } from "./DNSCertificateModal";
import { showHTTPCertificateModal } from "./HTTPCertificateModal";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
	localStorage.clear();
	vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	fetchMock.mockReset();
});

// The API rejects unknown meta properties (the key type is always ECDSA P-384), so the
// modals must only send meta fields that the certificate schema accepts.
async function submit(show: () => void, domain: string) {
	fetchMock.mockResolvedValue(new Response(JSON.stringify({ id: 1 }), { status: 201 }));
	render(
		<QueryClientProvider client={new QueryClient()}>
			<EasyModal.Provider />
		</QueryClientProvider>,
	);
	await act(async () => {
		show();
	});
	const input = await screen.findByRole("combobox", { expanded: false });
	fireEvent.change(input, { target: { value: domain } });
	fireEvent.keyDown(input, { key: "Enter", code: "Enter", keyCode: 13 });
	await waitFor(() => expect(input).toHaveValue(""));
	fireEvent.click(screen.getByRole("button", { name: "Save" }));
	await waitFor(() => expect(fetchMock).toHaveBeenCalled());
	return JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
}

describe("certificate modal payload", () => {
	it("DNS modal sends only dns_challenge in meta", async () => {
		const body = await submit(showDNSCertificateModal, "*.example.com");
		expect(body).toEqual({
			domain_names: ["*.example.com"],
			provider: "letsencrypt",
			meta: { dns_challenge: true },
		});
	});
	it("HTTP modal sends an empty meta", async () => {
		const body = await submit(showHTTPCertificateModal, "example.com");
		expect(body).toEqual({ domain_names: ["example.com"], provider: "letsencrypt", meta: {} });
	});
});
