/**
 * Contingut legal oficial de VelociCAT.
 *
 * Format suportat dins de `content`:
 * - Les línies que comencen per "## " es mostren com a títols de secció.
 * - Els paràgrafs separats per una línia en blanc es formaten automàticament.
 * - Els enllaços i correus electrònics es detecten automàticament a LegalDocumentView.
 */

export interface LegalDocument {
  title: string;
  eyebrow: string;
  subtitle: string;
  isDraft: boolean;
  updatedAt: string | null;
  content: string;
}

export const PRIVACY_POLICY: LegalDocument = {
  eyebrow: "Protecció de dades · RGPD",
  title: "Política de Privacidad",
  subtitle:
    "Información sobre el tratamiento de datos personales recogidos a través de la web y los canales de contacto de Velocicat.",
  isDraft: false,
  updatedAt: "11/12/2026",
  content: `## 1. Responsable del tratamiento

De conformidad con el Reglamento (UE) 2016/679 (RGPD), la Ley Orgánica 3/2018 (LOPDGDD) y la Ley 34/2002 (LSSI-CE), se informa de que el responsable del tratamiento es:

Nombre comercial: Velocicat
Titular o razón social: Octavi Moreno Griera
NIF: 46643922Z
Domicilio: Avellaners 18, 08240 l’Ametlla del Vallès
Correo de contacto y ejercicio de derechos: info@veloci.cat
Web: https://www.veloci.cat

## 2. Datos personales tratados

Se tratarán los datos facilitados a través del formulario web y otros canales de contacto: nombre, apellidos, correo electrónico, teléfono móvil, código postal, población, provincia, consultas y comentarios, intereses y datos relativos al registro y a los consentimientos. En caso de contratación, podrán solicitarse los datos adicionales necesarios para formalizar y ejecutar el servicio.

Los campos obligatorios serán los estrictamente necesarios para gestionar la solicitud. Si no se facilitan, podría no ser posible atenderla. El usuario deberá proporcionar datos veraces y evitar incluir datos de terceros o información sensible innecesaria.

## 3. Finalidades y bases jurídicas

a) Atender solicitudes de información, disponibilidad, presupuestos y consultas sobre alquiler de vehículos de competición y asistencia técnica o mecánica en rallies, incluyendo el envío de un correo de confirmación y el seguimiento de la solicitud. Base jurídica: medidas precontractuales solicitadas por el interesado (art. 6.1.b RGPD) o, para consultas generales, interés legítimo en atenderlas (art. 6.1.f RGPD).

b) Gestionar reservas, contratos, prestación de servicios, facturación y atención al cliente. Base jurídica: ejecución contractual (art. 6.1.b RGPD).

c) Mantener una relación comercial continuada y enviar por correo electrónico novedades, ofertas, promociones, incorporaciones de vehículos, información sobre próximas carreras, eventos y servicios de asistencia, así como noticias relacionadas con Velocicat y el mundo del rally. Base jurídica: consentimiento voluntario y expreso (art. 6.1.a RGPD y art. 21 LSSI-CE). La autorización es independiente de la solicitud de información y puede retirarse en cualquier momento.

d) Cumplir obligaciones legales, fiscales, contables y administrativas. Base jurídica: cumplimiento de obligaciones legales (art. 6.1.c RGPD).

## 4. Conservación de los datos

Los datos de consultas se conservarán durante el tiempo necesario para atenderlas y realizar su seguimiento.

Los contactos que hayan autorizado las comunicaciones comerciales permanecerán activos en el CRM de Velocicat para mantener una comunicación digital continuada, mientras no retiren su consentimiento, soliciten la baja o la supresión de sus datos y siempre que el tratamiento siga siendo necesario para dicha finalidad. Velocicat revisará periódicamente la pertinencia y actualización de los datos, evitando conservarlos cuando hayan dejado de ser necesarios.

Los datos de clientes se conservarán durante la relación contractual y los plazos legalmente exigibles. Una vez agotada la finalidad, se suprimirán o bloquearán cuando proceda para atender posibles responsabilidades. Podrá conservarse la información mínima necesaria para acreditar el consentimiento y respetar las bajas, evitando nuevos envíos no autorizados.

## 5. Destinatarios y proveedores

Velocicat no venderá los datos personales. Podrán comunicarse a autoridades cuando exista obligación legal y a destinatarios necesarios para prestar los servicios contratados. Los proveedores de alojamiento, CRM, correo y soporte tecnológico podrán acceder a los datos como encargados del tratamiento, sujetos a los acuerdos del artículo 28 del RGPD. No se prevén transferencias internacionales de datos personales fuera del Espacio Económico Europeo.

## 6. Comunicaciones comerciales y bajas

Los correos promocionales se enviarán únicamente a los contactos captados mediante la web que hayan autorizado expresamente su recepción. Podrán darse de baja gratuitamente mediante el enlace incluido en cada comunicación comercial o escribiendo a info@veloci.cat. La retirada no afecta a la licitud del tratamiento anterior ni a las comunicaciones necesarias para gestionar solicitudes o contratos. La baja comercial no implica necesariamente la supresión de datos que deban conservarse por otra finalidad legítima.

## 7. Derechos de las personas interesadas

El usuario podrá ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad cuando procedan, retirar su consentimiento y no ser objeto de decisiones exclusivamente automatizadas con efectos jurídicos o significativamente similares, en los términos del RGPD. Podrá oponerse en cualquier momento al tratamiento con fines de mercadotecnia directa.

Las solicitudes podrán dirigirse a info@veloci.cat o al domicilio del responsable. Si existen dudas razonables sobre la identidad, podrá solicitarse información adicional proporcionada. El usuario también podrá presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es).

## 8. Seguridad y confidencialidad

Velocicat aplicará medidas técnicas y organizativas apropiadas para proteger los datos frente a pérdida, alteración, divulgación y acceso no autorizado, limitando el acceso a las personas y proveedores autorizados.

## 9. Actualizaciones

Esta política podrá actualizarse para reflejar cambios normativos o en los tratamientos. Se informará a los usuarios de los cambios relevantes conforme a la normativa aplicable. Última actualización: 11/12/2026.`,
};
