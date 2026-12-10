# Third-party notices

## Phosphor Icons 2.1.1 via @iconify-json/ph (MIT)
Icon paths copied into src/components/icon-data.ts by scripts/gen-icons.ts. https://phosphoricons.com
Copyright (c) 2023 Phosphor Icons. MIT License: permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files, to deal in the Software without restriction, subject to including the
copyright notice and this permission notice in all copies. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.

## Nunito (SIL Open Font License 1.1)
Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito). Bundled via @expo-google-fonts/nunito.

## Inter (SIL Open Font License 1.1)
Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter). Bundled via @expo-google-fonts/inter.

## react-native-svg 15.16.0 (MIT)
Copyright (c) 2015-2016 Horcrux. MIT License.
Transitive dependencies: css-select, css-what, domhandler, domutils, domelementtype, entities, nth-check (BSD-2-Clause);
source-map (BSD-3-Clause); css-tree, dom-serializer (MIT); boolbase (ISC); mdn-data (CC0-1.0).

## Amiri Quran (SIL Open Font License 1.1)
Copyright 2010-2022 The Amiri Quran Project Authors (https://github.com/aliftype/amiri). Bundled via @expo-google-fonts/amiri-quran (V2).

## Quran text, translation, duas and hadith (V2)
- **Quran text:** Tanzil Quran Text (Uthmani), Copyright (C) 2007-2021 Tanzil Project, CC BY 3.0, https://tanzil.net/docs/text_license.
  Verbatim copies only. Bundled unchanged in `public/quran`.
- **English translation:** Saheeh International, published by QuranEnc.com (english_saheeh v1.1.2), https://quranenc.com/en/home/api.
  Republished unchanged, with publisher and version, under QuranEnc's terms. Bundled in `public/quran`.
- **Snapshots:** both taken from https://github.com/risan/quran-json (CC BY-SA 4.0, commit 6523a9a), which keeps them unchanged
  with checksums. `scripts/build-quran-data.ts` checks those checksums; the reformatted files in `public/quran` are shared
  under CC BY-SA 4.0 as far as that licence applies to them.
- **Hadith and Prophetic duas:** HadeethEnc.com (Encyclopedia of Translated Prophetic Hadiths), text, translation,
  explanation and lessons stored unchanged in `public/data`, under the IslamHouse/QuranEnc/HadeethEnc republishing policy:
  https://github.com/IslamHouse-API/multilingual-quran-hadith-islamic-content-database-api-hub
- **Recitation:** Mishary Rashid Alafasy, streamed from cdn.islamic.network (linked, not redistributed).
- **Word-by-word meanings:** Quran.com public API, fetched at runtime.
