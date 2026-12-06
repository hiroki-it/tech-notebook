---
title: 【IT技術の知見】暗号化プロトコル
description: 暗号化プロトコルの知見を記録しています。
tags:
  - "セキュリティ"
  - "ネットワークセキュリティ"
  - "アプリケーションデータの暗号化技術"
---

# 暗号化プロトコル

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 暗号化プロトコルの種類と扱われる階層

プロトコルとしての暗号化技術である『暗号化プロトコル』は、赤色で示してある。

![encryption_protocol](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/network/encryption_protocol.png)

> - [it-shikaku.jp - 技術要素 - 11.セキュリティ - 5.セキュリティ実装技術 - 1.ネットワークセキュリティ](https://www.it-shikaku.jp/top30.php?hidari=11-05-01.php&migi=km11-05.php)

<br>

## 02. 暗号化技術の目的

### 情報漏洩 (アプリケーションデータの盗み取り) を防ぐため

『共通鍵暗号方式』や『公開鍵暗号方式』によって実現される。

暗号アルゴリズムに基づく暗号方式を使用してアプリケーションデータを暗号化することによって、アプリケーションデータの情報漏洩を防ぐ。

![eavesdropping_tampering_spoofing_1](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/eavesdropping_tampering_spoofing_1.png)

> - [情報セキュリティの基本について \| 日本レコードマネジメント株式会社](https://nrm.recruitment.jp/column/detail/id=631)
> - [STRIDEモデルでセキュリティ対策 - ネットセキュリティ情報と説明](https://secure.stylemap.co.jp/enforce-security/security-measures-using-the-stride-model/)

<br>

### 改竄 (アプリケーションデータの書き換え) を防ぐため

『署名』や『ハッシュ関数』によって実現される。

署名とハッシュ関数を使用して、送信したアプリケーションデータと受信したアプリケーションデータが同じか否かを確認することによって、アプリケーションデータの改竄を防ぐ。

![eavesdropping_tampering_spoofing_2](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/eavesdropping_tampering_spoofing_2.png)

> - [情報セキュリティの基本について \| 日本レコードマネジメント株式会社](https://nrm.recruitment.jp/column/detail/id=631)
> - [STRIDEモデルでセキュリティ対策 - ネットセキュリティ情報と説明](https://secure.stylemap.co.jp/enforce-security/security-measures-using-the-stride-model/)

<br>

### なりすましを防ぐため

『署名』によって実現される。

署名を使用して正しい相手であることを認証することによって、なりすましを防ぐ。

![eavesdropping_tampering_spoofing_3](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/eavesdropping_tampering_spoofing_3.png)

> - [情報セキュリティの基本について \| 日本レコードマネジメント株式会社](https://nrm.recruitment.jp/column/detail/id=631)
> - [STRIDEモデルでセキュリティ対策 - ネットセキュリティ情報と説明](https://secure.stylemap.co.jp/enforce-security/security-measures-using-the-stride-model/)

<br>

### 否認を防ぐため

『署名』によって実現される。

署名の証跡によって、否認を防ぐ。

> - [情報セキュリティの基本について \| 日本レコードマネジメント株式会社](https://nrm.recruitment.jp/column/detail/id=631)
> - [STRIDEモデルでセキュリティ対策 - ネットセキュリティ情報と説明](https://secure.stylemap.co.jp/enforce-security/security-measures-using-the-stride-model/)

<br>

## 02-02. 【アプリケーション層】メールデータの暗号化技術

### S/MIME：Secure MIME

#### ▼ S/MIME とは

暗号化ダイジェスト (署名) を含む証明書をメールに添付することによって、公開鍵のなりすましを防ぐセキュリティ技術。

![s-mime](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/s-mime.png)

#### ▼ S/MIME における証明書

証明書を S/MIME に使用する場合、特に S/MIME 証明書という。

<br>

<br>

### OP25B (Outbound Port 25 Blocking)

ISP が、動的 IP アドレスを割り当てた利用者のネットワークから外部のメールサーバーの `25` 番ポートへの通信を遮断し、迷惑メールの送信を防ぐ技術である。

<br>

### SPF (Sender Policy Framework)

送信元ドメインの DNS に、メールの送信を許可するサーバーの IP アドレスを TXT レコードとして公開し、受信側が送信元の IP アドレスと照合することで、送信元ドメインのなりすましを防ぐ技術である。

<br>

<br>

<br>

## 02-03. 【アプリケーション層】リモート通信/操作やファイルフォワーディングの暗号化技術

### SSH：Secure Shell

#### ▼ SSH とは

![ssh_public-key-authentication](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/ssh_public-key-authentication.png)

公開鍵暗号方式に基づく暗号化プロトコル。

公開鍵暗号方式と、公開鍵認証方式やパスワード認証方式の技術を使用して、インターネットを経由し、サーバーのリモート通信/操作を実施する。

物理 Web サーバーであっても、Web サーバーであっても、SSH 公開鍵認証によるリモート通信/操作の仕組みは同じである。

<table>
  <thead>
    <tr>
      <th>要素</th>
      <th>Apache MINA/SSHD の場合</th>
      <th>OpenSSH の場合</th>
      <th>Putty の場合</th>
      <th>TeraTerm の場合</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>送信元マシン内</td>
      <td>-</td>
      <td>OpenSSH</td>
      <td>Putty</td>
      <td>TeraTerm</td>
    </tr>
    <tr>
      <td>宛先マシン内</td>
      <td>Apache MINA/SSHD</td>
      <td>OpenSSH</td>
      <td>-</td>
      <td>-</td>
    </tr>
  </tbody>
</table>

#### ▼ SSH ポートフォワーディング (SSH ポートフォワーディング)

ローカルマシンと踏み台サーバーの SSH 公開鍵認証と、ポートフォワーディングを組み合わせることによって、外部ネットワークのプライベートネットワーク内リモートサーバーに間接的にパケットを送受信する。

![ssh-port-forward](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/ssh-port-forward.png)

このリモートサーバーが、仮想環境の場合もあり、ホストと仮想環境の接続でも SSH ポートフォワーディングを使用している。

ホスト外部のパソコンから、ホスト上の仮想環境に接続したい場合、SSH ポートフォワーディングを使用することによって、ホストを踏み台とした仮想環境への接続が行えるようになる。

![docker_port-forwarding](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/docker_port-forwarding.png)

<br>

### SCP：Secure Copy Protocol

#### ▼ SCP とは

SSH を経由して、ファイルフォワーディングを実行する。

SSH の能力をより拡張したプロトコルである。

1. クライアントは、リモート通信先のサーバーにファイル送信を命令する。

2. サーバーは、Shell を使用して SCP プログラムを起動し、クライアントにファイルを送信する。

   ![scp_architecture](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/scp_architecture.png)

#### ▼ ファイルを要求する側に必要なソフトウェア

- WinSCP
- Filezilla

#### ▼ ファイルを送信する側に必要なソフトウェア

<br>

### SFTP：SSH File Transfer Protocol

#### ▼ SFTP とは

SSH を経由して、ファイルフォワーディングを実行する。

SSH と FTP を組み合わせたプロトコルではなく、SSH の能力をより拡張したものである。

<table>
  <thead>
    <tr>
      <th>要素</th>
      <th>Filezilla の場合</th>
      <th>WinSCP の場合</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>送信元マシン内</td>
      <td>Filezilla</td>
      <td>WinSCP</td>
    </tr>
    <tr>
      <td>宛先マシン内</td>
      <td>-</td>
      <td>-</td>
    </tr>
  </tbody>
</table>

<br>

### RDP：Remote Desktop Protocol (リモートデスクトッププロトコル)

#### ▼ リモートデスクトップとは

![encryption_protocol_remote-desktop](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/encryption_protocol_remote-desktop.png)

ゲートウェイマシン上で稼働するブラウザを経由して、異なるネットワーク内の Web アプリと通信する。

送信元マシンから宛先マシン上の Web アプリケーションに対してコピーアンドペーストできない場合がある。

その場合、ローカルマシンのコピーを一度リモート先にあるメモ帳などにペーストし、これをあらためてコピーアンドペーストするとよい。

<table>
  <thead>
    <tr>
      <th>役割</th>
      <th>概説</th>
      <th style="text-align:center">Chrome リモートデスクトップ</th>
      <th style="text-align:center">Guacamole</th>
      <th style="text-align:center">AWS Workspaces Applications</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>送信元マシン</td>
      <td>ゲートウェイマシンのクライアントである。</td>
      <td style="text-align:center">✅</td>
      <td style="text-align:center"></td>
      <td style="text-align:center"></td>
    </tr>
    <tr>
      <td>ゲートウェイマシン</td>
      <td>宛先マシンで稼働する Web アプリケーションのクライアントであり、ブラウザが稼働している。</td>
      <td style="text-align:center"></td>
      <td style="text-align:center">✅ (Guacamole サーバー + guacd)</td>
      <td style="text-align:center">✅</td>
    </tr>
    <tr>
      <td>宛先マシン</td>
      <td>異なるネットワーク内で Web アプリが稼働している。</td>
      <td style="text-align:center"></td>
      <td style="text-align:center"></td>
      <td style="text-align:center"></td>
    </tr>
  </tbody>
</table>

> - [【リモートデスクトップ】の仕組みとセキュリティ強化～インターネット接続と暗号化～ \| SEの道標](https://milestone-of-se.nesuke.com/sv-basic/windows-basic/remote-desktop-security/#toc1)
> - https://ja.helpleft.com/internet/what-is-remote-desktop-protocol.html
> - [Apache Guacamoleとは？詳細情報を解説 \| OSSサポートのOpenStandia™【NRI】](https://openstandia.jp/oss_info/guacamole/)

#### ▼ 他の暗号化プロトコルとの組み合わせ

ゲートウェイマシンとさえ通信できれば、該当のアプリケーションと通信できてしまうため、ゲートウェイマシン自体へのリクエストでも暗号化プロトコル (例：VPN) を使用したほうがよい。

例えば、VPN で許可されたユーザーのみがゲートウェイマシンへ通信できるようにしておく。

> - [【リモートデスクトップ】の仕組みとセキュリティ強化～インターネット接続と暗号化～ \| SEの道標](https://milestone-of-se.nesuke.com/sv-basic/windows-basic/remote-desktop-security/#toc2)

<br>

## 03. 【トランスポート層】ヘッダー情報の暗号化技術

### SSL/TLS：Secure Sockets Layer／Transport Layer Security

#### ▼ SSL/TLS とは

ハイブリッド暗号方式に基づく暗号化プロトコル。

SSL/TLS を使用した通信では、TLS ライブラリ (例：OpenSSL、BoringSSL、LibreSSL など) で証明書を作成し、認証方式に応じた場所へ証明書を設定する必要がある。

トランスポート層で、パケットペイロード内のアプリケーションデータの暗号化を担う。

パケットペイロード全体を暗号化したい場合は、IPSec を使用する必要がある。

![encryption_protocol_ssh-tls](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/encryption_protocol_ssh-tls.png)

> - [伝送データを暗号化しなければならない \| 日経クロステック（xTECH）](https://xtech.nikkei.com/it/article/COLUMN/20080609/307119/)

#### ▼ SNI (SSL/TLS の拡張)

宛先のサーバーに複数のサーバー証明書を配置できるようになる。

従来の SSL/TLS では、宛先のサーバーに単一のサーバー証明書しか配置できなかった。

仮想ホストを使用してサーバーに複数のドメインを設定していても、サーバー証明書は 1 つになってしまう。

各ドメインを異なるユーザーが使用するようなシステム (例：レンタルサーバー) では、ユーザーのドメインごとに SSL/TLS を分離できない。

これに対処するため、SNI を使用する。

> - https://www.idcf.jp/rentalserver/user-support/knowledge/ssl/sni.html
> - [SNI（Server Name Indication）の必要性 #サーバー - Qiita](https://qiita.com/ikm82/items/d48298d21ab46d102a67#sni%E3%81%AE%E5%BF%85%E8%A6%81%E6%80%A7)

#### ▼ `L5`〜`L7` のプロトコルの暗号化

`L5`〜`L7` のプロトコル (例：HTTP、HTTPS、SMTP、DNS、POP3 など) を暗号化する。

『`S`』 (例：SMTPS) や『`over TLS/SSL`』 (例：HTTP over TLS/SSL、SMTP over TLS/SSL) をつけて表記する。

暗号化プロトコルを使用する場合、`L6` にて `L7` のアプリケーションデータを暗号化/復号する。

Chrome では、HTTPS リクエストの使用時にサーバー証明書の不備 (例：自己署名サーバー証明書を使用している場合) があると、以下のような警告が表示される。

![ssl_invalid-connection-warning](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/ssl_invalid-connection-warning.jpg)

> - [TLSはWeb専用なの？ \| 日経クロステック（xTECH）](https://xtech.nikkei.com/it/atcl/column/16/072100153/072100007/)

<br>

### プロトコルの TLS 化の仕組み

#### ▼ 概要

1. 証明書ベース認証 (サーバー認証、クライアント認証、相互 TLS 認証) の種類に応じて、認証局が事前に証明書を発行する。
2. クライアントの TLS ライブラリは TLS ハンドシェイクを開始する。
3. クライアントが TLS バージョンや暗号スイートを送信し、サーバーが使用するものを返信する。
4. 証明書ベース認証 (サーバー認証、クライアント認証、相互 TLS 認証) を実施する。証明書ベース認証の種類に応じて、クライアントとサーバー間で証明書を送受信する。証明書の受信側は証明書の署名を検証する。
5. 暗号スイートで指定された鍵交換アルゴリズム (例：ECDHE) により、クライアントとサーバー間で鍵合意し、共通鍵を共有する。
6. TLS ハンドシェイクが完了する。
7. クライアントは共通鍵でアプリケーションデータを暗号化し、HTTPS リクエストをサーバーに送信する。サーバーは共通鍵でアプリケーションデータを復号する。

#### ▼ サーバー認証

サーバーがクライアントにサーバー証明書を送信し、クライアントがその証明書の署名を検証することで、通信相手のサーバーが正当であることを確認する。

#### ▼ クライアント認証

SSL/TLS プロトコルで暗号化するために、VPN ツール (例：Zscaler) が中間認証局として機能し、署名したクライアント証明書 (おそらくリーフ証明書と呼ぶ) を発行する。

このクライアント証明書を VPN のクライアント側 (例：開発 PC) に設定する必要がある。

また、クライアント側で仮想環境を作成したい場合、仮想環境内でクライアント証明書を信頼できるように設定する必要がある。

**＊設定例＊**

Docker であればプロキシを設定するか、Dockerfile にルート証明書を組み込む必要がある。

![vpn_certificate](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/vpn_certificate.png)

> - https://www.nrapki.jp/client-certificate/telework/
> - https://help.zscaler.com/zia/about-ssl-inspection
> - [Using Docker with Zscaler \| Docker Docs](https://docs.docker.com/guides/zscaler/#the-role-of-certificates-in-docker)

#### ▼ 相互 TLS 認証 (mTLS)

TLS ハンドシェイクで、双方向のピア認証を実施する。

サーバー認証では、HTTPS リクエストの宛先のみサーバー証明書を設定すればよい。

また、クライアント認証では送信元のみにクライアント証明書を設定すればよい。

一方で、相互 TLS 認証では送信元がクライアント証明書を、宛先がサーバー証明書を提示し、双方が相手の証明書を検証する。

![mtls](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/mtls.png)

> - [TLS相互認証（mTLS）とは、APIのmTLSを実装する](https://apidog.com/jp/blog/how-to-proceed-mtls-api/#mtls%E3%81%AE%E4%BB%95%E7%B5%84%E3%81%BF)

<br>

## 04. 【ネットワーク層】ヘッダー情報の暗号化技術

### IPsec：Internet Protocol Security

#### ▼ IPSec とは

共通鍵暗号方式に基づく暗号化プロトコル。

ネットワーク層で、パケットペイロード全体の暗号化を担う。

SSL/TLS プロトコルはアプリケーションデータしか暗号化できないため、より安全である。

例えば、リモートワーク時に、自宅 PC と会社のネットワークを VPN 接続するために使用される。

VPN 接続されると、自宅 PC からの TCP スリーウェイハンドシェイクが会社のルーターを通過するため、送信元 IP アドレスが会社のものにかわる。

情報漏洩を防げる。

![internet-vpn_ipsec](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/internet-vpn_ipsec.jpg)

> - [伝送データを暗号化しなければならない \| 日経クロステック（xTECH）](https://xtech.nikkei.com/it/article/COLUMN/20080609/307119/)

#### ▼ IPsec によるパケットのカプセル化

IPsec では、元の IP ヘッダーを含むデータに ESP トレーラを付加して全体を暗号化し、ESP の認証データとヘッダー、新しい IP ヘッダーを付加することで、パケットをカプセル化する。

![ipsec_encapsulation](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/ipsec_encapsulation.jpg)

<br>

### VPN：Virtual Private Network (仮想プライベートネットワーク)

#### ▼ サイト間 VPN

異なるネットワーク間で安全な通信をするための仕組み。

![vpn_between_network](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/vpn_between_network.png)

| 要素 | AWS Site-to-Site VPN の場合 | Fortinet の場合 |
| --- | --- | --- |
| 拠点 A のネットワーク | Amazon VPC | 拠点内ネットワーク |
| 拠点 A の VPN ゲートウェイ | AWS Virtual Private Gateway または AWS Transit Gateway | FortiGate |
| VPN トンネル | IPsec | IPsec |
| 拠点 B の VPN ゲートウェイ | Customer Gateway Device | FortiGate |
| 拠点 B のネットワーク | On-premises network | 拠点内ネットワーク |

#### ▼ リモートアクセス VPN

利用者の端末から別のネットワークに接続し、リモートデスクトッププロトコルよりも広い範囲のサーバーやサービスと通信できる仕組み。

<table>
  <thead>
    <tr>
      <th>要素</th>
      <th>Fortinet の場合</th>
      <th>OpenVPN の場合</th>
      <th>Zscaler の場合</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>送信元マシン内</td>
      <td>FortiClient</td>
      <td>OpenVpnClient</td>
      <td>Zapp (クラウド Zscaler のクライアントツール)</td>
    </tr>
    <tr>
      <td>中継 VPN マシン内</td>
      <td>FortiGate</td>
      <td>OpenVpn</td>
      <td>SDP ゲートウェイ (クラウド Zscaler の VPN マシン)</td>
    </tr>
    <tr>
      <td>宛先マシン内</td>
      <td>-</td>
      <td>-</td>
      <td>-</td>
    </tr>
  </tbody>
</table>

> - www.amazon.co.jp/dp/B0756SS7N3
> - https://www.securelink.com/blog/whats-difference-vpn-desktop-sharing-remote-access/
> - https://www.netmotionsoftware.com/ja/blog/connectivity/jpn-5-vpn-protocols
> - [クラウドセキュリティ ソリューション Zscaler](https://www.iim.co.jp/products/zscaler/zpa/)

##### ▼ アプリケーションデータの暗号化/復号

リクエスト時、SSL/TLS プロトコルによって通信は暗号化され、接続先のネットワーク内にある VPN ゲートウェイというプロキシサーバーで復号される。

反対にレスポンス時、VPN ゲートウェイで再び暗号化され、クライアントに返信される。

接続先のネットワーク内のサーバがリクエストを受信するとき、リクエストの IP アドレスは VPN ゲートウェイのものになっている。

![internet-vpn_ssl](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/security/internet-vpn_ssl.jpg)

> - [SSL-VPNの実現方式 \| インターネットVPN \| ネットワークのおべんきょしませんか？](https://www.n-study.com/internet-vpn/ssl-vpn-overview/)

<br>
