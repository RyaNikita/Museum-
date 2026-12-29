# Музей каляк-маляк

Сімейний застосунок: дитячі малюнки й ліплення живуть у намальованому музеї. Малюнків, пошт і паролів у репозиторії немає, вони лежать у Firestore за входом.

- `js/config.js`: налаштування Firebase (`null` = музей лише на цьому пристрої, зі зразками).
- `firebase/firestore.rules`: правила доступу, пошту власника вписувати лише в консолі.
- Перед публікацією: `sh build-sw.sh`.
- `js/lib`: three.js (MIT), Firebase (Apache 2.0), MediaPipe Tasks Vision і модель Magic Touch (Apache 2.0).
- На localhost: `?local` без бази, `?emu` на емуляторах Firebase.
