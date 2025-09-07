/**
 * ```text
 *                                  1  1  1  1  1  1
 *    0  1  2  3  4  5  6  7  8  9  0  1  2  3  4  5
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  |                      ID                       |
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  |QR|   Opcode  |AA|TC|RD|RA|   Z    |   RCODE   |
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  |                    QDCOUNT                    |
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  |                    ANCOUNT                    |
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  |                    NSCOUNT                    |
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  |                    ARCOUNT                    |
 *  +--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+--+
 *  ```
 */
export interface DNSHeader {
	/**
	 * **Packet Identifier**
	 *
	 * @size 16bits
	 * @description A random ID assigned to query packets. Response packets must reply with the same ID.
	 * @example 1234
	 */
	ID: number;
	/**
	 * **Query/Response Indicator**
	 *
	 * @size 1bit
	 * @description 1 for a reply packet, 0 for a question packet.
	 * @example 1
	 */
	QR: number;
	/**
	 * **Operation Code**
	 *
	 * @size 4bits
	 * @description Specifies the kind of query in a message.
	 * @example 0
	 */
	OPCODE: number;
	/**
	 * **Authoritative Answer**
	 *
	 * @size 1bit
	 * @description 1 if the responding server "owns" the domain queried, i.e., it's authoritative.
	 * @example 0
	 */
	AA: number;
	/**
	 * **Truncation**
	 *
	 * @size 1bit
	 * @description 1 if the message is larger than 512 bytes. Always 0 in UDP responses.
	 * @example 0
	 */
	TC: number;
	/**
	 * **Recursion Desired**
	 *
	 * @size 1bit
	 * @description Sender sets this to 1 if the server should recursively resolve this query, 0 otherwise.
	 * @example 0
	 */
	RD: number;
	/**
	 * **Recursion Available**
	 *
	 * @size 1bit
	 * @description Server sets this to 1 to indicate that recursion is available.
	 * @example 0
	 */
	RA: number;
	/**
	 * **Reserved**
	 *
	 * @size 3bits
	 * @description Used by DNSSEC queries. At inception, it was reserved for future use.
	 * @example 0
	 */
	Z: number;
	/**
	 * **Response Code**
	 *
	 * @size 4bits
	 * @description Response code indicating the status of the response.
	 * @example 0
	 */
	RCODE: number;
	/**
	 * **Question Count**
	 *
	 * @size 16bits
	 * @description Number of questions in the Question section.
	 * @example 0
	 */
	QDCOUNT: number;
	/**
	 * **Answer Record Count**
	 *
	 * @size 16bits
	 * @description Number of records in the Answer section.
	 * @example 0
	 */
	ANCOUNT: number;
	/**
	 * **Authority Record Count**
	 *
	 * @size 16bits
	 * @description Number of records in the Authority section.
	 * @example 0
	 */
	NSCOUNT: number;
	/**
	 * **Additional Record Count**
	 *
	 * @size 16bits
	 * @description Number of records in the Additional section.
	 * @example 0
	 */
	ARCOUNT: number;
}

export interface DNSQuestion {
	/**
	 * The domain name encoded as a sequence of labels.
	 *
	 * @description \<length>\<content>
	 * @example \x06google\x03com\x00 // (in hex: 06 67 6f 6f 67 6c 65 03 63 6f 6d 00)
	 */
	name: string;
	/**
	 * `1` for an A record, `5` for a CNAME record etc., full list [here](https://www.rfc-editor.org/rfc/rfc1035#section-3.2.2)
	 *
	 * @size 2bytes
	 * @example 1
	 */
	type: RRTypeEnum;
	/**
	 * usually set to `1` (full list [here](https://www.rfc-editor.org/rfc/rfc1035#section-3.2.4))
	 *
	 * @size 2bytes
	 * @example 1
	 */
	class: RRClassEnum;
}

export interface DNSAnswer extends DNSQuestion {
	/**
	 * **TTL(Time-To-Live)**
	 *
	 * @description The duration in seconds a record can be cached before requerying.
	 * @size 4bytes
	 * @example 60
	 */
	ttl: number;
	/**
	 * **Length(`RDLENGTH`)**
	 *
	 * @description Length of the RDATA field in bytes.
	 * @size 2bytes
	 * @example 4
	 */
	length: number;
	/**
	 * **Data(`RDATA`)**
	 *
	 * @description Data specific to the record type.
	 * @example 8.8.8.8
	 */
	data: string;
}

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
