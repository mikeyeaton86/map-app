/**
 * Terrafold Map block (editor). Plain JavaScript with no build step, so the source is what ships.
 * The front end is rendered in PHP (terrafold_render_block), so this file only builds the editor UI.
 */
( function ( wp ) {
	'use strict';

	var el = wp.element.createElement;
	var Fragment = wp.element.Fragment;
	var useState = wp.element.useState;
	var useEffect = wp.element.useEffect;
	var __ = wp.i18n.__;
	var sprintf = wp.i18n.sprintf;
	var apiFetch = wp.apiFetch;
	var be = wp.blockEditor;
	var c = wp.components;
	var cfg = window.terrafoldBlock || {};

	var RATIOS = [
		{ label: '16:9', value: '16/9' },
		{ label: '16:10', value: '16/10' },
		{ label: '3:2', value: '3/2' },
		{ label: '4:3', value: '4/3' },
		{ label: '1:1', value: '1/1' },
		{ label: '4:5', value: '4/5' },
		{ label: '9:16', value: '9/16' },
		{ label: '21:9', value: '21/9' },
	];

	/** Map ID from an ID, an embed link or a pasted embed snippet. */
	function parseId( raw ) {
		raw = String( raw || '' ).trim();
		var m = raw.match( /\/embed\/([A-Za-z0-9_-]{1,64})/ );
		if ( m ) {
			return m[ 1 ];
		}
		return /^[A-Za-z0-9_-]{1,64}$/.test( raw ) ? raw : '';
	}

	function cssRatio( r ) {
		return String( r || '16/10' ).replace( '/', ' / ' );
	}

	/** Loads the connected account's maps through the site's own REST route. */
	function useMaps( fresh ) {
		var s = useState( { loading: !! cfg.connected, maps: [], error: '', connected: !! cfg.connected } );
		var state = s[ 0 ];
		var set = s[ 1 ];
		useEffect(
			function () {
				if ( ! cfg.connected ) {
					return;
				}
				var live = true;
				set( function ( prev ) {
					return Object.assign( {}, prev, { loading: true } );
				} );
				apiFetch( { path: '/terrafold/v1/maps' + ( fresh ? '?fresh=1' : '' ) } )
					.then( function ( r ) {
						if ( live ) {
							set( { loading: false, maps: r.maps || [], error: r.error || '', connected: !! r.connected, workspace: r.workspace } );
						}
					} )
					.catch( function ( e ) {
						if ( live ) {
							set( { loading: false, maps: [], error: ( e && e.message ) || __( 'Could not load your maps.', 'terrafold' ), connected: true } );
						}
					} );
				return function () {
					live = false;
				};
			},
			[ fresh ]
		);
		return state;
	}

	function SettingsLink( props ) {
		if ( ! cfg.canManage ) {
			return null;
		}
		return el( 'a', { href: cfg.settingsUrl, target: '_blank', rel: 'noopener noreferrer' }, props.children );
	}

	function MapPicker( props ) {
		var data = props.data;
		var value = props.value;
		if ( ! data.connected ) {
			return null;
		}
		if ( data.loading ) {
			return el( c.Spinner );
		}
		var options = [ { label: __( 'Choose a map…', 'terrafold' ), value: '' } ].concat(
			data.maps.map( function ( m ) {
				return { label: sprintf( /* translators: 1: map name, 2: number of places */ __( '%1$s (%2$d places)', 'terrafold' ), m.title || __( 'Untitled map', 'terrafold' ), m.places ), value: m.id };
			} )
		);
		if ( value && ! data.maps.some( function ( m ) { return m.id === value; } ) ) {
			options.push( { label: sprintf( /* translators: %s: map ID */ __( 'Map %s', 'terrafold' ), value ), value: value } );
		}
		return el(
			Fragment,
			null,
			data.error ? el( c.Notice, { status: 'warning', isDismissible: false }, data.error ) : null,
			el(
				'div',
				{ className: 'terrafold-block-row' },
				el( c.SelectControl, {
					label: __( 'Your maps', 'terrafold' ),
					value: value,
					options: options,
					onChange: function ( id ) {
						var m = data.maps.filter( function ( x ) { return x.id === id; } )[ 0 ];
						props.onPick( id, m ? m.title : '' );
					},
					__nextHasNoMarginBottom: true,
					__next40pxDefaultSize: true,
				} ),
				el( c.Button, { variant: 'secondary', onClick: props.onRefresh, label: __( 'Refresh list', 'terrafold' ), icon: 'update', __next40pxDefaultSize: true } )
			)
		);
	}

	function IdField( props ) {
		var s = useState( props.value || '' );
		var text = s[ 0 ];
		var setText = s[ 1 ];
		var parsed = parseId( text );
		return el(
			'form',
			{
				className: 'terrafold-block-row',
				onSubmit: function ( e ) {
					e.preventDefault();
					if ( parsed ) {
						props.onPick( parsed, '' );
					}
				},
			},
			el( c.TextControl, {
				label: props.label || __( 'Map ID or embed link', 'terrafold' ),
				value: text,
				placeholder: 'https://…/embed/abc123',
				onChange: setText,
				help: text && ! parsed ? __( 'That doesn’t look like a Terrafold map ID or embed link.', 'terrafold' ) : undefined,
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} ),
			el( c.Button, { variant: 'primary', type: 'submit', disabled: ! parsed, __next40pxDefaultSize: true }, __( 'Embed', 'terrafold' ) )
		);
	}

	function Edit( props ) {
		var a = props.attributes;
		var setA = props.setAttributes;
		var r = useState( 0 );
		var refresh = r[ 0 ];
		var setRefresh = r[ 1 ];
		var data = useMaps( refresh );
		var blockProps = be.useBlockProps();

		function pick( id, title ) {
			setA( { mapId: id, mapTitle: title || '', title: a.title || title || '' } );
		}
		function onRefresh() {
			setRefresh( refresh + 1 );
		}

		var current = data.maps.filter( function ( m ) { return m.id === a.mapId; } )[ 0 ];
		var src = cfg.appUrl && a.mapId ? cfg.appUrl + '/embed/' + encodeURIComponent( a.mapId ) : '';

		var sideMapControls = el(
			c.PanelBody,
			{ title: __( 'Map', 'terrafold' ), initialOpen: true },
			data.connected
				? el( MapPicker, { data: data, value: a.mapId, onPick: pick, onRefresh: onRefresh } )
				: el( IdField, { key: a.mapId, value: a.mapId, onPick: pick } ),
			data.connected ? null : el( 'p', { className: 'terrafold-block-note' }, el( SettingsLink, null, __( 'Connect your Terrafold account', 'terrafold' ) ), cfg.canManage ? ' ' + __( 'to pick maps by name.', 'terrafold' ) : '' ),
			current && current.siteAllowed === false
				? el( c.Notice, { status: 'warning', isDismissible: false }, __( 'This site isn’t on the map’s Allowed websites list in Terrafold, so visitors here will see the free version. Add this site’s address there.', 'terrafold' ) )
				: null,
			el( c.TextControl, {
				label: __( 'Title for screen readers', 'terrafold' ),
				value: a.title,
				onChange: function ( v ) { setA( { title: v } ); },
				help: __( 'Describes the map to people using screen readers, for example “Our store locations”.', 'terrafold' ),
				__nextHasNoMarginBottom: true,
				__next40pxDefaultSize: true,
			} )
		);

		var sideSize = el(
			c.PanelBody,
			{ title: __( 'Size', 'terrafold' ), initialOpen: true },
			el( c.RadioControl, {
				label: __( 'Sizing', 'terrafold' ),
				selected: a.sizing,
				options: [
					{ label: __( 'Keep a shape (aspect ratio)', 'terrafold' ), value: 'ratio' },
					{ label: __( 'Fixed height', 'terrafold' ), value: 'height' },
				],
				onChange: function ( v ) { setA( { sizing: v } ); },
			} ),
			a.sizing === 'ratio'
				? el(
					Fragment,
					null,
					el( c.SelectControl, { label: __( 'Shape on computers', 'terrafold' ), value: a.ratio, options: RATIOS, onChange: function ( v ) { setA( { ratio: v } ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } ),
					el( c.SelectControl, { label: __( 'Shape on phones', 'terrafold' ), value: a.mobileRatio, options: RATIOS, onChange: function ( v ) { setA( { mobileRatio: v } ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } )
				)
				: el(
					Fragment,
					null,
					el( c.RangeControl, { label: __( 'Height on computers (px)', 'terrafold' ), value: a.height, min: 240, max: 1400, step: 10, onChange: function ( v ) { setA( { height: v || 600 } ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } ),
					el( c.RangeControl, { label: __( 'Height on phones (px)', 'terrafold' ), value: a.mobileHeight, min: 240, max: 1200, step: 10, onChange: function ( v ) { setA( { mobileHeight: v || 480 } ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } )
				),
			el( c.RangeControl, { label: __( 'Rounded corners (px)', 'terrafold' ), value: a.radius, min: 0, max: 48, onChange: function ( v ) { setA( { radius: v === undefined ? 12 : v } ); }, __nextHasNoMarginBottom: true, __next40pxDefaultSize: true } ),
			el( c.ToggleControl, { label: __( 'Load when scrolled into view', 'terrafold' ), checked: a.lazy, onChange: function ( v ) { setA( { lazy: v } ); }, help: __( 'Keeps pages fast. Turn off for a map at the very top of the page.', 'terrafold' ), __nextHasNoMarginBottom: true } )
		);

		var inspector = el( be.InspectorControls, null, sideMapControls, sideSize );

		if ( ! cfg.appUrl ) {
			return el(
				'div',
				blockProps,
				el(
					c.Placeholder,
					{ icon: 'location-alt', label: __( 'Terrafold Map', 'terrafold' ), className: 'terrafold-block-placeholder' },
					el( 'p', null, __( 'Terrafold isn’t set up on this site yet.', 'terrafold' ), ' ', el( SettingsLink, null, __( 'Add your Terrafold address', 'terrafold' ) ) )
				)
			);
		}

		if ( ! a.mapId ) {
			return el(
				'div',
				blockProps,
				inspector,
				el(
					c.Placeholder,
					{ icon: 'location-alt', label: __( 'Terrafold Map', 'terrafold' ), instructions: __( 'Pick one of your maps, or paste its map ID or embed link from Terrafold.', 'terrafold' ), className: 'terrafold-block-placeholder' },
					data.connected ? el( MapPicker, { data: data, value: '', onPick: pick, onRefresh: onRefresh } ) : null,
					el( IdField, { label: data.connected ? __( 'Or paste a map ID or embed link', 'terrafold' ) : undefined, onPick: pick } ),
					data.connected ? null : el( 'p', { className: 'terrafold-block-note' }, el( SettingsLink, null, __( 'Connect your Terrafold account', 'terrafold' ) ), cfg.canManage ? ' ' + __( 'to pick maps by name.', 'terrafold' ) : '' )
				)
			);
		}

		var style = {
			position: 'relative',
			width: '100%',
			borderRadius: ( a.radius || 0 ) + 'px',
			overflow: 'hidden',
			background: '#f4efe6',
		};
		if ( a.sizing === 'height' ) {
			style.height = ( a.height || 600 ) + 'px';
		} else {
			style.aspectRatio = cssRatio( a.ratio );
		}

		return el(
			'div',
			blockProps,
			inspector,
			el(
				'div',
				{ className: 'terrafold-block-preview', style: style },
				el( 'iframe', {
					src: src,
					title: a.title || __( 'Interactive map', 'terrafold' ),
					style: { position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 },
					allow: 'fullscreen; geolocation',
					referrerPolicy: 'strict-origin-when-cross-origin',
				} ),
				props.isSelected ? null : el( 'div', { className: 'terrafold-block-shield' } )
			)
		);
	}

	wp.blocks.registerBlockType( 'terrafold/map', {
		edit: Edit,
		save: function () {
			return null;
		},
	} );
} )( window.wp );
