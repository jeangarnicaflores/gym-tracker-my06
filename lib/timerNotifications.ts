import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Notifications from 'expo-notifications';

/*
  Aviso local cuando termina el temporizador.

  Al iniciar la cuenta regresiva se programa una notificacion para la hora
  exacta en que llega a 00:00. La entrega el sistema operativo, asi que
  aparece aunque la app este en segundo plano o el telefono bloqueado.
  Con la app abierta no se muestra el banner, porque la pantalla ya avisa.

  En el APK se programa como alarma (setAlarmClock): Android la entrega a la
  hora exacta aunque el telefono este bloqueado o en ahorro de bateria, y
  suena con assets/sounds/timer_done.wav. En Expo Go no existe ese sonido ni
  el permiso de alarma exacta, asi que se usa el sonido por defecto.
*/

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Nombre del archivo incluido por el plugin de expo-notifications en app.json. */
const CUSTOM_SOUND = 'timer_done.wav';
// Android no permite cambiar el sonido de un canal ya creado: canal nuevo.
const CHANNEL_ID = isExpoGo ? 'timer-finished' : 'timer-finished-alarm';
const SOUND = isExpoGo ? 'default' : CUSTOM_SOUND;
/** Un aviso por pantalla de temporizador: programar de nuevo reemplaza el anterior. */
const notificationId = (instance: string) => `countdown-timer-finished-${instance}`;

let configured = false;
let permissionAsked = false;

const configure = async () => {
  if (configured || Platform.OS === 'web') return;
  configured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Temporizador',
      description: 'Aviso cuando el temporizador llega a 00:00',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 400, 200, 400, 200, 400],
      sound: SOUND,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
  }
};

const ensurePermission = async () => {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  // Solo se pregunta una vez por sesion para no insistir si el usuario dijo que no.
  if (permissionAsked || !current.canAskAgain) return false;
  permissionAsked = true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
};

export const scheduleTimerFinishedNotification = async (
  instance: string,
  deadlineMs: number,
  label?: string
) => {
  if (Platform.OS === 'web') return;

  try {
    await configure();
    if (!(await ensurePermission())) return;

    await Notifications.cancelScheduledNotificationAsync(notificationId(instance)).catch(
      () => undefined
    );

    // El sistema no acepta fechas pasadas; al menos 1 segundo en el futuro.
    const fireAt = Math.max(deadlineMs, Date.now() + 1_000);

    await Notifications.scheduleNotificationAsync({
      identifier: notificationId(instance),
      content: {
        title: '⏱️ Tiempo completado',
        body: label
          ? `Terminó "${label}". ¡A la siguiente serie!`
          : 'El temporizador llegó a 00:00. ¡A la siguiente serie!',
        sound: SOUND,
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        channelId: CHANNEL_ID,
        // Sin permiso de alarma exacta Android lo degrada a 'bestEffort'.
        delivery: isExpoGo ? 'bestEffort' : 'alarmClock',
      },
    });
  } catch (error) {
    console.warn('No se pudo programar el aviso del temporizador', error);
  }
};

export const cancelTimerFinishedNotification = async (instance: string) => {
  if (Platform.OS === 'web') return;

  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId(instance));
    await Notifications.dismissNotificationAsync(notificationId(instance));
  } catch {
    // No habia aviso programado o visible.
  }
};
