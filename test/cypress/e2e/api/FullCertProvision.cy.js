/// <reference types="cypress" />

// Certificates are issued by Angie's ACME module against the step-ca test server of the
// CI stack. The test DNS server sends _acme-challenge lookups to Angie's own DNS server.

describe('Full Certificate Provisions', () => {
	let token;
	let httpCertID;

	before(() => {
		cy.resetUsers();
		cy.getToken().then((tok) => {
			token = tok;
		});
	});

	it('Should be able to create new http certificate', () => {
		cy.task('backendApiPost', {
			token: token,
			path:  '/api/angie/certificates',
			data:  {
				domain_names: [
					'website1.example.com'
				],
				meta: {
					dns_challenge: false
				},
				provider: 'letsencrypt'
			}
		}).then((data) => {
			cy.validateSwaggerSchema('post', 201, '/angie/certificates', data);
			expect(data).to.have.property('id');
			expect(data.id).to.be.greaterThan(0);
			expect(data.provider).to.be.equal('letsencrypt');
			expect(data.meta).to.have.property('letsencrypt_certificate');
			httpCertID = data.id;
		});
	});

	it('Should be able to create new DNS certificate', () => {
		cy.task('backendApiPost', {
			token: token,
			path:  '/api/angie/certificates',
			data:  {
				domain_names: [
					'website2.example.com'
				],
				meta: {
					dns_challenge: true,
				},
				provider: 'letsencrypt'
			}
		}).then((data) => {
			cy.validateSwaggerSchema('post', 201, '/angie/certificates', data);
			expect(data).to.have.property('id');
			expect(data.id).to.be.greaterThan(0);
			expect(data.provider).to.be.equal('letsencrypt');
			expect(data.meta.dns_challenge).to.be.equal(true);
		});
	});

	it('Should be able to create new wildcard certificate', () => {
		cy.task('backendApiPost', {
			token: token,
			path:  '/api/angie/certificates',
			data:  {
				domain_names: [
					'*.website3.example.com',
					'website3.example.com'
				],
				meta: {
					dns_challenge: true,
				},
				provider: 'letsencrypt'
			}
		}).then((data) => {
			cy.validateSwaggerSchema('post', 201, '/angie/certificates', data);
			expect(data).to.have.property('id');
			expect(data.domain_names).to.include('*.website3.example.com');
		});
	});

	it('Should reject a wildcard certificate without the DNS challenge', () => {
		cy.task('backendApiPost', {
			token: token,
			path:  '/api/angie/certificates',
			data:  {
				domain_names: [
					'*.website4.example.com'
				],
				meta: {
					dns_challenge: false,
				},
				provider: 'letsencrypt'
			},
			returnOnError: true,
		}).then((data) => {
			cy.validateSwaggerSchema('post', 400, '/angie/certificates', data);
			expect(data.error.code).to.equal(400);
		});
	});

	it('Should reject certbot only options', () => {
		cy.task('backendApiPost', {
			token: token,
			path:  '/api/angie/certificates',
			data:  {
				domain_names: [
					'website4.example.com'
				],
				meta: {
					dns_challenge: true,
					key_type: 'rsa',
				},
				provider: 'letsencrypt'
			},
			returnOnError: true,
		}).then((data) => {
			cy.validateSwaggerSchema('post', 400, '/angie/certificates', data);
			expect(data.error.code).to.equal(400);
		});
	});

	it('Should be able to renew a certificate', () => {
		cy.task('backendApiPost', {
			token: token,
			path:  `/api/angie/certificates/${httpCertID}/renew`,
		}).then((data) => {
			cy.validateSwaggerSchema('post', 200, '/angie/certificates/{certID}/renew', data);
			expect(data.id).to.be.equal(httpCertID);
		});
	});

	it('Should be able to delete a certificate', () => {
		cy.task('backendApiDelete', {
			token: token,
			path:  `/api/angie/certificates/${httpCertID}`,
		}).then((data) => {
			cy.validateSwaggerSchema('delete', 200, '/angie/certificates/{certID}', data);
			expect(data).to.be.equal(true);
		});
	});
});
