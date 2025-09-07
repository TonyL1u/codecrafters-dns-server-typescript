export enum RRTypeEnum {
	/** a host address */
	A = 1,
	/** an authoritative name server */
	ND,
	/** a mail destination (Obsolete - use MX) */
	MD,
	/** a mail forwarder (Obsolete - use MX) */
	MF,
	/** the canonical name for an alias */
	CNAME,
	/** marks the start of a zone of authority */
	SOA,
	/** a mailbox domain name (EXPERIMENTAL) */
	MB,
	/** a mail group member (EXPERIMENTAL) */
	MG,
	/** a mail rename domain name (EXPERIMENTAL) */
	MR,
	/** a null RR (EXPERIMENTAL) */
	NULL,
	/** a well known service description */
	WKS,
	/** a domain name pointer */
	PTR,
	/** host information */
	HINFO,
	/** mailbox or mail list information */
	MINFO,
	/** mail exchange */
	MX,
	/** text strings */
	TXT
}

export enum RRClassEnum {
	/** the Internet */
	IN = 1,
	/** the CSNET class (Obsolete - used only for examples in some obsolete RFCs) */
	CS,
	/** the CHAOS class */
	CH,
	/** Hesiod [Dyer 87] */
	HS
}
