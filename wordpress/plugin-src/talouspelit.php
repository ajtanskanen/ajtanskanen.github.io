<?php
/**
 * Plugin Name: Talouspelit
 * Description: Talouspoliittiset selainpelit upotettavina. Lyhytkoodi: [talouspeli peli="elakejahti"]. Kaikki pelit: [talouspeli peli="lista"].
 * Version: 1.2.0
 * Author: Antti Tanskanen
 * Author URI: https://ajtanskanen.github.io
 * Requires at least: 5.0
 * Requires PHP: 7.0
 * Text Domain: talouspelit
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Games bundled with the plugin: slug => [title, initial iframe height in px].
 * The iframe grows or shrinks to fit the game once it has loaded.
 */
function talouspelit_games() {
	return array(
		'fipo-palikat'     => array( 'FIPO-palikat: sopeuta 11 miljardia', 900 ),
		'fipo-palikat-pro' => array( 'FIPO-palikat Pro: mahdoton taso', 900 ),
		'vm-invaders'      => array( 'VM invaders', 800 ),
		'vaalirata'        => array( 'Vaalirata: tie eduskuntaan', 800 ),
		'tuottavuusloikka' => array( 'Tuottavuusloikka', 800 ),
		'tupo-tykit'       => array( 'TUPO-tykit: työmarkkinoiden kaksintaistelu', 800 ),
		'elakejahti'       => array( 'Eläkejahti: nuori sukupolvi sokkelossa', 900 ),
		'elakelinna'       => array( 'Eläkelinna: nuori etsii eläkeaarrettaan', 800 ),
		'elakelinna-3d'    => array( 'Eläkelinna 3D: zombit tulevat silmille', 800 ),
	);
}

function talouspelit_shortcode( $atts ) {
	$atts  = shortcode_atts(
		array(
			'peli'    => '',
			'korkeus' => '',
			'leveys'  => '', // "leveä" or "koko" for wide / full-width alignment in block themes
		),
		$atts,
		'talouspeli'
	);
	$games = talouspelit_games();
	$slug  = sanitize_key( $atts['peli'] );

	if ( 'lista' === $slug ) {
		$out = '<ul class="talouspelit-lista">';
		foreach ( $games as $key => $game ) {
			$out .= '<li><code>[talouspeli peli="' . esc_html( $key ) . '"]</code> – ' . esc_html( $game[0] ) . '</li>';
		}
		return $out . '</ul>';
	}
	if ( ! isset( $games[ $slug ] ) ) {
		return current_user_can( 'edit_posts' )
			? '<p><strong>Talouspelit:</strong> tuntematon peli "' . esc_html( $atts['peli'] ) . '". Vaihtoehdot: ' . esc_html( implode( ', ', array_keys( $games ) ) ) . '.</p>'
			: '';
	}

	wp_enqueue_script( 'talouspelit-host' );

	$height = absint( $atts['korkeus'] );
	if ( ! $height ) {
		$height = $games[ $slug ][1];
	}
	$align = '';
	if ( 'leveä' === $atts['leveys'] || 'levea' === $atts['leveys'] || 'wide' === $atts['leveys'] ) {
		$align = ' alignwide';
	} elseif ( 'koko' === $atts['leveys'] || 'full' === $atts['leveys'] ) {
		$align = ' alignfull';
	}
	$src = plugins_url( 'games/' . $slug . '.html', __FILE__ );

	return sprintf(
		'<div class="talouspeli-wrap%1$s"><iframe class="talouspeli" src="%2$s" title="%3$s" loading="lazy" allow="fullscreen; pointer-lock" style="display:block;width:100%%;height:%4$dpx;border:0;overflow:hidden;" data-fixed-height="%5$s"></iframe></div>',
		esc_attr( $align ),
		esc_url( $src ),
		esc_attr( $games[ $slug ][0] ),
		$height,
		$atts['korkeus'] ? '1' : '0'
	);
}
add_shortcode( 'talouspeli', 'talouspelit_shortcode' );

function talouspelit_register_assets() {
	wp_register_script( 'talouspelit-host', plugins_url( 'host.js', __FILE__ ), array(), '1.0.0', true );
}
add_action( 'wp_enqueue_scripts', 'talouspelit_register_assets' );
