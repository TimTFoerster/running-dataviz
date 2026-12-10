<script lang="ts">
	import Header from '#lib/components/Header.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
	import { PAGE_COLORS } from '#lib/constants.js';

	const colors = PAGE_COLORS.kontakt;
</script>

<svelte:head>
	<title>Kontakt & Infos – Meine kleine Olympiade</title>
</svelte:head>

<header>
	<Header />
</header>

<main class="story" style:--page-primary={colors.primary}>
	<h1>Kontakt & Infos</h1>

	<StorySection title="Über das Projekt" headingLevel={2}>
		<div class="text">
			<p>
				In der ersten Jahreshälfte 2026 habe ich für einen Halbmarathon trainiert, die meisten
				Läufe im Münchner Olympiapark. Dabei habe ich fast immer Musik gehört. Diese Seite
				untersucht, ob und wie die Musik meine Läufe beeinflusst hat.
			</p>
		</div>
	</StorySection>

	<StorySection title="Kontakt" headingLevel={2}>
		<div class="text">
			<!-- TODO: Kontaktmöglichkeit eintragen, z. B. E-Mail-Adresse oder Profil-Link. -->
			<p>[Kontaktmöglichkeit]</p>
		</div>
	</StorySection>

	<StorySection title="Daten" headingLevel={2}>
		<ul class="text">
			<li>Laufdaten: meine eigenen Aufzeichnungen (GPS, Pace, Puls, Schrittfrequenz).</li>
			<li>Musik: mein Hörverlauf während der Läufe, mit Audio-Features wie BPM, Energie, Stimmung und Tanzbarkeit.</li>
			<li>
				Karte: Kartendaten von
				<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-Mitwirkende</a>.
			</li>
		</ul>
	</StorySection>

	<StorySection title="Icons" headingLevel={2}>
		<ul class="text">
			<li>
				<a href="https://fonts.google.com/icons">Material Symbols</a> von Google.
			</li>
			<li>
				Icon „Tanzen“ von <a href="https://icons8.com">Icons8</a>.
			</li>
		</ul>
	</StorySection>
</main>

<style>
	.story {
		container: story / inline-size;
		display: flex;
		flex-direction: column;
		gap: 3rem;
		/* Same width and edges as data header plus tile list on the other pages. */
		flex: none;
		width: var(--content-width);
		height: 100vh;
		overflow-y: scroll;
		padding: 1rem var(--list-padding) 4rem 2rem;
		/* Text column as wide as the data header's text, content where the tile list starts. */
		--story-text-width: calc(var(--data-header-width) - 4rem);
		--story-gap: calc(2rem + var(--list-padding));
		background-color: var(--page-primary);
		color: var(--light);
	}

	.story h1 {
		line-height: 1.1;
	}

	.text {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 36rem;
		margin: 0;
		padding-left: 0;
		list-style: none;
		font-size: 1.1rem;
		line-height: 1.4;
	}

	.text a {
		color: inherit;
		text-decoration: underline;
	}
</style>
