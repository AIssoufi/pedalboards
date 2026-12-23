-- The published facts of a plugin (#448): its official page, the formats offered on each system, free
-- or paid, its licence, and the download that holds it with other plugins. NULL says that a fact is
-- not known, which the plugin page says too: a plugin that the owner added starts without any.
ALTER TABLE plugins ADD COLUMN officialUrl TEXT;
ALTER TABLE plugins ADD COLUMN systems TEXT CHECK (json_valid(systems));
ALTER TABLE plugins ADD COLUMN price TEXT CHECK (price IN ('free', 'paid'));
ALTER TABLE plugins ADD COLUMN licence TEXT;
ALTER TABLE plugins ADD COLUMN package TEXT;

-- The values of data/plugin-facts.json, where the proofs stay. Each statement sets the new columns of
-- one seed plugin and nothing else: a plugin that the owner changed keeps the changes, and one that
-- the owner deleted has no row left to update.
UPDATE plugins SET officialUrl = 'https://abgate.sourceforge.io/', systems = '{"linux":["lv2"]}', price = 'free', licence = 'LGPL-3.0-or-later', package = NULL WHERE id = 'abgate';
UPDATE plugins SET officialUrl = 'http://quitte.de/dsp/caps.html#AutoFilter', systems = '{"linux":["ladspa"],"macos":["ladspa"]}', price = 'free', licence = 'GPL-3.0-or-later', package = 'CAPS' WHERE id = 'c-autofilter';
UPDATE plugins SET officialUrl = 'http://quitte.de/dsp/caps.html#Plate', systems = '{"linux":["ladspa"],"macos":["ladspa"]}', price = 'free', licence = 'GPL-3.0-or-later', package = 'CAPS' WHERE id = 'c-plate-versatile-plate-reverb';
UPDATE plugins SET officialUrl = 'http://quitte.de/dsp/caps.html#PlateX2', systems = '{"linux":["ladspa"],"macos":["ladspa"]}', price = 'free', licence = 'GPL-3.0-or-later', package = 'CAPS' WHERE id = 'c-platex2-stereo-in-out-versatile-plate-reverb';
UPDATE plugins SET officialUrl = 'http://quitte.de/dsp/caps.html#Spice', systems = '{"linux":["ladspa"],"macos":["ladspa"]}', price = 'free', licence = 'GPL-3.0-or-later', package = 'CAPS' WHERE id = 'c-spice';
UPDATE plugins SET officialUrl = 'http://quitte.de/dsp/caps.html#White', systems = '{"linux":["ladspa"],"macos":["ladspa"]}', price = 'free', licence = 'GPL-3.0-or-later', package = 'CAPS' WHERE id = 'c-white-white-noise-generator';
UPDATE plugins SET officialUrl = 'https://distrho.sourceforge.io/plugins.html', systems = '{"linux":["lv2","vst2","vst3","standalone"],"windows":["lv2","vst2","vst3","standalone"],"macos":["lv2","vst2","vst3"]}', price = 'free', licence = 'ISC', package = NULL WHERE id = 'kars';
UPDATE plugins SET officialUrl = 'https://distrho.sourceforge.io/plugins.html', systems = '{"linux":["lv2","vst2","vst3","standalone"],"windows":["lv2","vst2","vst3","standalone"],"macos":["lv2","vst2","vst3","standalone"]}', price = 'free', licence = 'GPL-2.0-or-later', package = NULL WHERE id = 'nekobi';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = 'LGPL-2.0-or-later', package = 'FluidPlug' WHERE id = 'fluid-brass';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = 'LGPL-2.0-or-later', package = 'FluidPlug' WHERE id = 'fluid-chromatic-percussion';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = 'LGPL-2.0-or-later', package = 'FluidPlug' WHERE id = 'fluid-ensemble';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = 'LGPL-2.0-or-later', package = 'FluidPlug' WHERE id = 'fluid-guitars';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = 'LGPL-2.0-or-later', package = 'FluidPlug' WHERE id = 'fluid-organs';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = 'LGPL-2.0-or-later', package = 'FluidPlug' WHERE id = 'fluid-pianos';
UPDATE plugins SET officialUrl = 'https://gitlab.com/drobilla/fomp', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'Fomp' WHERE id = 'auto-wah';
UPDATE plugins SET officialUrl = 'https://gitlab.com/drobilla/fomp', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'Fomp' WHERE id = 'cs-chorus-1';
UPDATE plugins SET officialUrl = 'https://gitlab.com/drobilla/fomp', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'Fomp' WHERE id = 'cs-chorus-2';
UPDATE plugins SET officialUrl = 'https://guitarix.org/', systems = '{"linux":["lv2"]}', price = 'free', licence = NULL, package = 'Guitarix' WHERE id = 'gxdelay-stereo';
UPDATE plugins SET officialUrl = 'https://guitarix.org/', systems = '{"linux":["lv2"]}', price = 'free', licence = NULL, package = 'Guitarix' WHERE id = 'gxdetune';
UPDATE plugins SET officialUrl = 'https://guitarix.org/', systems = '{"linux":["lv2"]}', price = 'free', licence = NULL, package = 'Guitarix' WHERE id = 'gxecho-stereo';
UPDATE plugins SET officialUrl = 'https://guitarix.org/', systems = '{"linux":["lv2"]}', price = 'free', licence = NULL, package = 'Guitarix' WHERE id = 'gxexpander';
UPDATE plugins SET officialUrl = 'https://guitarix.org/', systems = '{"linux":["lv2"]}', price = 'free', licence = NULL, package = 'Guitarix' WHERE id = 'gxmultibanddelay';
UPDATE plugins SET officialUrl = 'https://guitarix.org/', systems = '{"linux":["lv2"]}', price = 'free', licence = NULL, package = 'Guitarix' WHERE id = 'gxbooster';
UPDATE plugins SET officialUrl = 'https://launchpad.net/invada-studio/lv2', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'Invada Studio LV2 plugins' WHERE id = 'invada-stereo-phaser-stereo-in';
UPDATE plugins SET officialUrl = 'https://launchpad.net/invada-studio/lv2', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'Invada Studio LV2 plugins' WHERE id = 'invada-stereo-phaser-sum-l-r-in';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-ambience';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2","au"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-detune';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-epiano';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-overdrive';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2","au"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-repsycho';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2","au"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-ringmod';
UPDATE plugins SET officialUrl = 'https://sourceforge.net/projects/mda-vst/', systems = '{"linux":["lv2","vst2"],"windows":["vst2"],"macos":["vst2"]}', price = 'free', licence = NULL, package = 'mda VST plug-ins' WHERE id = 'mda-vocoder';
UPDATE plugins SET officialUrl = 'https://github.com/mod-audio/mod-utilities', systems = NULL, price = 'free', licence = NULL, package = 'mod-utilities' WHERE id = 'highpassfilter';
UPDATE plugins SET officialUrl = 'https://github.com/ssj71/rkrlv2', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-only', package = 'rkrlv2' WHERE id = 'rkr-distortion';
UPDATE plugins SET officialUrl = 'https://github.com/mod-audio/sooperlooper-lv2-plugin', systems = NULL, price = 'free', licence = 'GPL-2.0-or-later', package = NULL WHERE id = 'sooperlooper';
UPDATE plugins SET officialUrl = 'https://tomscii.sig7.se/tap-plugins/ladspa/doubler.html', systems = '{"linux":["ladspa"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'TAP-plugins' WHERE id = 'tap-fractal-doubler';
UPDATE plugins SET officialUrl = 'https://tomscii.sig7.se/tap-plugins/ladspa/dynamics.html', systems = '{"linux":["ladspa"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'TAP-plugins' WHERE id = 'tap-mono-dynamics';
UPDATE plugins SET officialUrl = 'https://tomscii.sig7.se/tap-plugins/ladspa/dynamics.html', systems = '{"linux":["ladspa"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'TAP-plugins' WHERE id = 'tap-stereo-dynamics';
UPDATE plugins SET officialUrl = 'https://tomscii.sig7.se/tap-plugins/ladspa/eq.html', systems = '{"linux":["ladspa"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'TAP-plugins' WHERE id = 'tap-equalizer-bw';
UPDATE plugins SET officialUrl = 'https://tomscii.sig7.se/tap-plugins/ladspa/pinknoise.html', systems = '{"linux":["ladspa"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'TAP-plugins' WHERE id = 'tap-pink-fractal-noise';
UPDATE plugins SET officialUrl = 'https://tomscii.sig7.se/tap-plugins/ladspa/reflector.html', systems = '{"linux":["ladspa"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'TAP-plugins' WHERE id = 'tap-reflector';
UPDATE plugins SET officialUrl = 'https://x42-plugins.com/x42/x42-midifilter', systems = '{"linux":["lv2"],"windows":["lv2"],"macos":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'x42 MIDI Filter Collection' WHERE id = 'midi-event-filter';
UPDATE plugins SET officialUrl = 'https://x42-plugins.com/x42/x42-midifilter', systems = '{"linux":["lv2"],"windows":["lv2"],"macos":["lv2"]}', price = 'free', licence = 'GPL-2.0-or-later', package = 'x42 MIDI Filter Collection' WHERE id = 'midi-chromatic-transpose';
UPDATE plugins SET officialUrl = 'https://codeberg.org/falkTX/FluidPlug', systems = NULL, price = 'free', licence = NULL, package = 'FluidPlug' WHERE id = 'red-zeppelin-5';
UPDATE plugins SET officialUrl = 'https://github.com/brummer10/GxUVox720k.lv2', systems = '{"linux":["lv2"],"windows":["lv2"]}', price = 'free', licence = NULL, package = 'GxPlugins.lv2' WHERE id = 'gxuvox720k';
UPDATE plugins SET officialUrl = 'https://github.com/brummer10/GxGuvnor.lv2', systems = '{"linux":["lv2"],"windows":["lv2"]}', price = 'free', licence = NULL, package = 'GxPlugins.lv2' WHERE id = 'gxguvnor';
UPDATE plugins SET officialUrl = 'https://github.com/brummer10/GxVBassPreAmp.lv2', systems = '{"linux":["lv2"],"windows":["lv2"]}', price = 'free', licence = NULL, package = 'GxPlugins.lv2' WHERE id = 'gxvbasspreamp';
UPDATE plugins SET officialUrl = 'https://github.com/ssj71/infamousPlugins', systems = '{"linux":["lv2"]}', price = 'free', licence = 'GPL-2.0-only', package = 'Infamous Plugins' WHERE id = 'the-infamous-mindi';
UPDATE plugins SET officialUrl = NULL, systems = NULL, price = NULL, licence = NULL, package = NULL WHERE id = 'ph-1-phaser-mono';
UPDATE plugins SET officialUrl = 'https://k-devices.com/products/wov/', systems = '{"windows":["vst2","vst3"],"macos":["vst2","vst3","au"]}', price = 'paid', licence = NULL, package = NULL WHERE id = 'wov';
