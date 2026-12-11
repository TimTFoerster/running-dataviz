<script lang="ts">
	import ChapterPage from '#lib/components/ChapterPage.svelte';
	import StorySection from '#lib/components/StorySection.svelte';
</script>

<ChapterPage
	page="projekt"
	lead="In der ersten Jahreshälfte 2026 habe ich für einen Halbmarathon trainiert, die meisten Läufe im Münchner Olympiapark. Dabei habe ich fast immer Musik gehört. Diese Seite untersucht, ob und wie die Musik meine Läufe beeinflusst hat."
>
	<StorySection title="Methodik" headingLevel={2}>
		<ul class="text">
			<li>
				Pace im Vergleich zu üblich: Ich vergleiche meine Pace während eines Songs mit meiner
				Pace an denselben Stellen in anderen Läufen, damit Hügel, Kurven und Ampeln nicht
				mitzählen. Auch Aufwärmen und Auslaufen fallen so heraus, weil sie meist an denselben
				Stellen stattfinden. Jeder Messpunkt zählt nach der Zeit, für die er steht: Die Uhr
				zeichnet bei Tempowechseln öfter auf, ein einfacher Mittelwert über die Punkte würde
				kurze Sprints überbewerten.
			</li>
			<li>
				Takt: Halbes und doppeltes Tempo zählen als im Takt, 170 Schritte zu 85 BPM passen
				also auch.
			</li>
			<li>
				Übersprungene Songs: Als übersprungen zählt ein Song, wenn ich ihn innerhalb der
				ersten Minute weitergeschaltet habe. Später weitergeschaltete Songs zählen als gehört.
				Songs, die ich nur übersprungen habe, fehlen in den Auswertungen über Songs.
			</li>
			<li>
				Ermüdung und Genres: Nur Läufe ab 3 km und nur Messpunkte, während Musik lief und ich
				gelaufen (nicht gegangen) bin. Das erste Zehntel eines Laufs enthält das Aufwärmen.
				Unterschiede zwischen Genres können auch daher kommen, wann im Lauf sie liefen.
			</li>
			<li>
				Höhe: Die aufgezeichnete Höhe schwankt zwischen Tagen um Hunderte Meter und wird
				deshalb nicht ausgewertet.
			</li>
		</ul>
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
</ChapterPage>

<style>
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
