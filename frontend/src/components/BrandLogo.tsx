import styles from "./BrandLogo.module.css";

export function BrandLogo() {
	return (
		<div className={styles.brand}>
			<img src="/images/logo.svg" width={44} height={44} alt="" />
			Angie Proxy Manager
		</div>
	);
}
